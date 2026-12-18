"""Generate cached daily Git development reports and optionally append to Google Sheets.

Usage:
  python run_daily_report.py --limit 100
  python run_daily_report.py --limit 100 --write
  python run_daily_report.py --date 2026-12-18 --limit 100 --write --unit-tests --update-tests

--update-tests updates only column F for an existing date.
Verification describes the current environment, not historical commits.
"""
import argparse
import hashlib
import json
import re
from collections import defaultdict
from datetime import datetime
from pathlib import Path

import gspread
import requests

from ai import report_generator
from google_sheets import get_spreadsheet
from report_cache import get_cached_report
from test_ai_wbs_generation import collect_commits
from test_collector import collect as collect_verification, summarize as summarize_verification

SHEET_NAME = 'AI 일일 보고서'
HEADERS = ['날짜', '작업 영역', '주요 개발 내용', '변경 파일', '커밋 수',
           '테스트 결과', '미완료 및 이슈', '커밋 SHA 목록', '보고서 생성 일시', '입력 지문']
CACHE_DIR = Path(__file__).resolve().parent / 'cache' / 'daily'


def _date_of(commit):
    return str(commit.get('date', ''))[:10]


def _paths(report):
    result = []
    for item in report.get('files', []):
        path = item if isinstance(item, str) else (
            item.get('path') or item.get('file_path') or item.get('filename') or ''
        ) if isinstance(item, dict) else ''
        if path and path not in result:
            result.append(path)
    return result


def _commit_paths(commit, report):
    """Prefer Git's observed file list; AI report files are fallback only."""
    git_paths = _paths({'files': commit.get('files') or []})
    return git_paths if git_paths else _paths(report)


def _category(paths):
    found = set()
    for path in paths:
        p = path.replace('\\', '/').lower()
        if p.startswith('frontend/'):
            found.add('Frontend')
        elif p.startswith('backend/'):
            found.add('Backend')
        elif p.startswith('rag/'):
            found.add('RAG')
        elif '/test/' in p or p.endswith('.test.js'):
            found.add('Test')
        else:
            found.add('기타')
    return ', '.join(sorted(found)) or '기타'


def _fingerprint(entries):
    payload = {'model': report_generator.MODEL_NAME,
               'commits': sorted(item['commit']['hash'] for item in entries)}
    return hashlib.sha256(json.dumps(payload, sort_keys=True).encode()).hexdigest()


def _daily_ai_summary(date, entries, fingerprint):
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    cache_path = CACHE_DIR / f'{date}-{fingerprint[:16]}.json'
    if cache_path.exists():
        try:
            data = json.loads(cache_path.read_text(encoding='utf-8'))
            if data.get('fingerprint') == fingerprint and isinstance(data.get('summary'), dict):
                print(f'[일일 캐시 사용] {date}')
                return data['summary']
        except (OSError, ValueError):
            pass

    details = []
    for item in entries:
        commit, report = item['commit'], item['report']
        details.append({
            'sha': commit['hash'][:7],
            'message': commit.get('message', '').splitlines()[0],
            'main_task': report.get('main_task', ''),
            'code_changes': report.get('code_changes', []),
            'purpose': report.get('purpose', ''),
            'test_result': report.get('test_result', '미확인'),
        })
    prompt = (
        '다음은 실제 Git 커밋에 기반한 하루의 개발 기록이다. 한국어 JSON 객체만 출력하라. '
        '필수 키: "summary"(하루 주요 작업을 구체적으로 요약한 문자열), '
        '"issues"(명시적으로 확인된 미완료/문제만 작성, 없으면 "확인된 이슈 없음"). '
        '입력에 없는 테스트 성공, 담당자, 일정, 문제를 추측하지 마라. '
        '동일한 의미의 작업은 묶되 실제 작업 내용을 유지하라.\\n'
        + json.dumps({'date': date, 'commits': details}, ensure_ascii=False)
    )
    response = requests.post(
        report_generator.OLLAMA_URL,
        json={'model': report_generator.MODEL_NAME, 'prompt': prompt,
              'stream': False, 'format': 'json',
              'options': {'temperature': 0.1, 'num_ctx': 8192, 'num_predict': 900}},
        timeout=300,
    )
    response.raise_for_status()
    raw = response.json().get('response', '')
    result = json.loads(raw)
    if not isinstance(result, dict) or not isinstance(result.get('summary'), str) or not result['summary'].strip():
        raise ValueError(f'{date}: 일일 AI 보고서 형식 오류')
    summary = {'summary': result['summary'].strip(),
               'issues': str(result.get('issues') or '확인된 이슈 없음').strip()}
    temp = cache_path.with_suffix('.tmp')
    temp.write_text(json.dumps({'fingerprint': fingerprint, 'summary': summary}, ensure_ascii=False, indent=2), encoding='utf-8')
    temp.replace(cache_path)
    print(f'[일일 캐시 저장] {date}')
    return summary


def _build_rows(commits, target_date, verification=None):
    groups = defaultdict(list)
    seen = set()
    for commit in commits:
        sha = str(commit.get('hash', '')).lower()
        date = _date_of(commit)
        if sha in seen or not re.fullmatch(r'\\d{4}-\\d{2}-\\d{2}', date):
            continue
        seen.add(sha)
        if target_date and date != target_date:
            continue
        report = get_cached_report(commit)
        if not isinstance(report, dict):
            raise RuntimeError(f'{sha[:7]}: 분석 실패. 시트 기록을 중단합니다.')
        # A valid commit must not be discarded just because AI omitted 'files'.
        groups[date].append({'commit': commit, 'report': report})

    rows = []
    for date in sorted(groups):
        entries = groups[date]
        files = sorted({p for item in entries for p in _commit_paths(item['commit'], item['report'])})
        categories = _category(files)
        # AI-generated test descriptions are not execution evidence.
        test_text = summarize_verification(verification) if verification else '미실행 (검증 명령을 실행하지 않음)'
        fingerprint = _fingerprint(entries)
        summary = _daily_ai_summary(date, entries, fingerprint)
        shas = sorted(item['commit']['hash'] for item in entries)
        rows.append([date, categories, summary['summary'], '\\n'.join(files), len(shas),
                     test_text, summary['issues'], '\\n'.join(shas),
                     datetime.now().astimezone().isoformat(timespec='seconds'), fingerprint])
    return rows


def _existing_dates(spreadsheet):
    try:
        sheet = spreadsheet.worksheet(SHEET_NAME)
    except gspread.WorksheetNotFound:
        return {}
    values = sheet.get('A2:J')
    return {str(row[0]).strip(): (row[9] if len(row) > 9 else '')
            for row in values if row and str(row[0]).strip()}


def _write(spreadsheet, rows, update_tests=False):
    try:
        sheet = spreadsheet.worksheet(SHEET_NAME)
    except gspread.WorksheetNotFound:
        sheet = spreadsheet.add_worksheet(title=SHEET_NAME, rows=1000, cols=len(HEADERS))
        sheet.update(range_name='A1:J1', values=[HEADERS], value_input_option='RAW')
        sheet.freeze(rows=1)

    existing_rows = sheet.get('A2:J')
    existing = {
        str(row[0]).strip(): {
            'row_number': index + 2,
            'fingerprint': row[9] if len(row) > 9 else ''
        }
        for index, row in enumerate(existing_rows)
        if row and str(row[0]).strip()
    }

    fresh = []
    updated_tests = 0
    for row in rows:
        date = row[0]
        if date in existing:
            info = existing[date]
            if update_tests:
                sheet.update(
                    range_name=f"F{info['row_number']}",
                    values=[[row[5]]],
                    value_input_option='RAW'
                )
                updated_tests += 1
                print(f'[테스트 결과 갱신] {date}')

            if info['fingerprint'] != row[9]:
                print(f'[날짜 변경 감지] {date}: 기존 개발 보고서는 덮어쓰지 않음')
            else:
                print(f'[중복 제외] {date}')
        else:
            fresh.append(row)

    if fresh:
        sheet.append_rows(fresh, value_input_option='RAW')
    print(f"[기록 완료] '{SHEET_NAME}' 신규 {len(fresh)}일 추가, 테스트 결과 {updated_tests}건 갱신")


def main():
    parser = argparse.ArgumentParser(description='Git 날짜별 AI 종합 보고서')
    parser.add_argument('--limit', type=int, default=100, help='조회할 Git 커밋 수')
    parser.add_argument('--date', help='특정 날짜 YYYY-MM-DD')
    parser.add_argument('--write', action='store_true', help='Google Sheets에 기록')
    parser.add_argument('--verify', action='store_true', help='현재 실행 중인 서버 응답 확인')
    parser.add_argument('--unit-tests', action='store_true', help='서버 응답 확인 및 실제 단위 테스트 실행')
    parser.add_argument('--update-tests', action='store_true', help='기존 날짜의 테스트 결과(F열)만 갱신')
    args = parser.parse_args()

    if args.limit < 1:
        parser.error('--limit은 1 이상이어야 합니다.')
    if args.date:
        try:
            if datetime.strptime(args.date, '%Y-%m-%d').strftime('%Y-%m-%d') != args.date:
                raise ValueError()
        except ValueError:
            parser.error('--date는 YYYY-MM-DD 형식이어야 합니다.')
    if args.update_tests and not (args.write and args.date and (args.verify or args.unit_tests)):
        parser.error('--update-tests는 --write, --date 및 --verify 또는 --unit-tests가 필요합니다.')

    spreadsheet = get_spreadsheet()
    existing = _existing_dates(spreadsheet)
    print(f'[기존 일일 보고서] {len(existing)}일')
    verification = collect_verification(run_unit_tests=args.unit_tests) if (args.verify or args.unit_tests) else None
    if verification:
        print('[실제 검증 결과]\n' + summarize_verification(verification))
    rows = _build_rows(collect_commits(args.limit), args.date, verification)
    print(f'[미리보기] {len(rows)}일')
    for row in rows:
        print(f'  {row[0]} | {row[1]} | {row[4]}커밋 | {row[2][:100]}')
        if row[0] in existing:
            print('    [이미 존재] 기존 보고서는 유지')
    if args.write:
        _write(spreadsheet, rows, update_tests=args.update_tests)
    else:
        print('미리보기 완료. Google Sheets 변경 없음.')


if __name__ == '__main__':
    main()
