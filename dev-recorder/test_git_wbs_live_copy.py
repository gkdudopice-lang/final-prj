"""Live integration test: write Git WBS proposals ONLY to a copied worksheet.

Run in dev-recorder:
    python test_git_wbs_live_copy.py             # read-only preflight
    python test_git_wbs_live_copy.py --write-copy # create and edit copy only

No MySQL changes, no production sheet writes. The test copy is left for review.
"""
import argparse
import hashlib
import json
import re
from datetime import datetime
from zoneinfo import ZoneInfo

from google_sheets import get_spreadsheet
from ai.wbs_generator import generate_wbs_proposals, classify
from ai_wbs_sheet import (SHEET_NAME, HEADERS, CATEGORIES, _records,
                          _heading_positions, get_existing_keys, write_new_sheet)
from report_cache import get_cached_report
from test_ai_wbs_generation import collect_commits


def snapshot(ws):
    """A:P records plus Gantt header; enough to detect unintended source edits."""
    data = {"rows": ws.get(f'A4:P{ws.row_count}'), "gantt_header": ws.row_values(4)[16:]}
    return hashlib.sha256(json.dumps(data, ensure_ascii=False, sort_keys=True).encode()).hexdigest()


def count_by_key(ws):
    counts = {}
    for _, row in _records(ws):
        sha = str(row[12]).strip().lower()
        cat = str(row[1]).strip().upper()
        if re.fullmatch(r'[0-9a-f]{40}', sha) and cat in CATEGORIES:
            counts[(sha, cat)] = counts.get((sha, cat), 0) + 1
    return counts


class CopyOnlyBook:
    """Route every worksheet lookup and duplicate to the disposable test sheet."""
    def __init__(self, book, copy):
        self._book = book
        self._copy = copy

    def worksheet(self, name):
        if name != SHEET_NAME:
            raise RuntimeError('테스트에서는 AI 개발 로그 이름만 허용합니다.')
        return self._copy

    def duplicate_sheet(self, sheet_id, **kwargs):
        if sheet_id != self._copy.id:
            raise RuntimeError('원본 시트 복사/수정 시도 차단')
        return self._book.duplicate_sheet(sheet_id, **kwargs)

    def batch_update(self, body):
        for request in body.get('requests', []):
            for item in request.values():
                if isinstance(item, dict):
                    r = item.get('range') or item.get('destination') or {}
                    if isinstance(r, dict) and 'sheetId' in r and r['sheetId'] != self._copy.id:
                        raise RuntimeError('원본 sheetId를 참조한 쓰기 요청 차단')
        return self._book.batch_update(body)


def gather(limit, existing):
    seen = set(existing)
    proposals = []
    for commit in collect_commits(limit):
        sha = str(commit.get('hash') or commit.get('commit_hash') or '').lower().strip()
        if not re.fullmatch(r'[0-9a-f]{40}', sha):
            raise RuntimeError('잘못된 SHA: ' + sha)
        cats = {classify(f.get('path', '')) for f in commit.get('files', [])
                if isinstance(f, dict) and f.get('path')}
        if cats and all((sha, cat) in seen for cat in cats):
            continue
        report = get_cached_report(commit)
        if not isinstance(report, dict):
            raise RuntimeError('AI 분석 실패: ' + sha[:7])
        for proposal in generate_wbs_proposals(report, commit):
            key = (sha, proposal['구분'])
            if key not in seen:
                proposals.append(proposal)
                seen.add(key)
    return proposals


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--limit', type=int, default=20)
    ap.add_argument('--write-copy', action='store_true')
    args = ap.parse_args()
    if args.limit < 1:
        ap.error('--limit must be positive')
    book = get_spreadsheet()
    original = book.worksheet(SHEET_NAME)
    if original.row_values(4)[:16] != HEADERS:
        raise RuntimeError('원본 헤더 불일치')
    original_headings = _heading_positions(_records(original))
    original_counts = count_by_key(original)
    before = snapshot(original)
    proposals = gather(args.limit, set(original_counts))
    expected = {(str(p['커밋 SHA']).lower(), p['구분']) for p in proposals}
    print(f'[원본] sheetId={original.id} / 분야별 기록 {sum(original_counts.values())}행')
    print(f'[신규 후보] {len(proposals)}행 / 고유 키 {len(expected)}개')
    for p in proposals:
        print(f"  {p['구분']:<12} {p['커밋 SHA'][:7]} {p['설명']}")
    if not args.write_copy:
        print('[읽기 전용] 변경 없음. 복사본에만 기록하려면 --write-copy')
        return
    if not proposals:
        print('[중단] 신규 후보 없음. 복사본 생성 불필요')
        return
    name = 'Git통합테스트 ' + datetime.now(ZoneInfo('Asia/Seoul')).strftime('%Y%m%d_%H%M%S')
    copy = book.duplicate_sheet(original.id, new_sheet_name=name)
    print(f'[복사본 생성] {name} / sheetId={copy.id}')
    try:
        proxy = CopyOnlyBook(book, copy)
        write_new_sheet(proposals, lambda: proxy)
        after_counts = count_by_key(copy)
        for key, count in original_counts.items():
            if after_counts.get(key, 0) != count:
                raise AssertionError(f'기존 Git 기록 변경/중복: {key} ({count} -> {after_counts.get(key,0)})')
        for key in expected:
            if after_counts.get(key, 0) != original_counts.get(key, 0) + 1:
                raise AssertionError(f'신규 기록 누락/중복: {key}')
        copy_headings = _heading_positions(_records(copy))
        if set(copy_headings) != set(original_headings):
            raise AssertionError('대분류 제목 누락')
        if copy.row_values(4)[16:][:len(original.row_values(4)[16:])] != original.row_values(4)[16:]:
            raise AssertionError('기존 간트 날짜 헤더 변경')
        if snapshot(original) != before:
            raise AssertionError('원본 A:P 또는 간트 헤더가 변경됨')
        print(f'[통과] 신규 {len(expected)}개 분야별 기록 삽입')
        print('[통과] 기존 분야별 기록, 대분류, 간트 날짜 헤더 및 원본 보존')
        print(f'[확인] Google Sheets의 "{name}" 탭을 확인하세요.')
        print('[주의] 복사본의 간트 셀 색상 및 모든 수동 셀 서식은 자동 검증하지 않았습니다.')
    except Exception:
        print(f'[실패] "{name}" 복사본을 확인하세요. 원본은 쓰기 대상으로 사용하지 않았습니다.')
        raise


if __name__ == '__main__':
    main()
