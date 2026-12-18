"""Generate evidence-grounded development reports with local Ollama."""
import json
import re
import time
import requests

OLLAMA_URL = 'http://localhost:11434/api/generate'
MODEL_NAME = 'qwen2.5:3b'
TIMEOUT = 300
MAX_DIFF_LENGTH = 12000
MAX_ATTEMPTS = 3


def prepare_diff(commit):
    diff = str(commit.get('diff') or '')
    if len(diff) <= MAX_DIFF_LENGTH:
        return diff
    parts = diff.split('===== FILE:')
    selected = []
    length = 0
    for index, content in enumerate(parts):
        if not content.strip():
            continue
        section = ('===== FILE:' + content) if index else content
        remaining = MAX_DIFF_LENGTH - length
        if remaining <= 0:
            break
        if len(section) > remaining:
            selected.append(section[:remaining] + '\n[해당 파일 변경 내용 일부 생략]')
            break
        selected.append(section)
        length += len(section)
    return '\n'.join(selected) + '\n\n[일부 파일 또는 변경 내용이 길이 제한으로 생략됨]'


def parse_json_response(response_text):
    text = response_text.strip()
    text = re.sub(r'^```(?:json)?\s*', '', text, flags=re.IGNORECASE)
    text = re.sub(r'\s*```$', '', text)
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        start, end = text.find('{'), text.rfind('}')
        if start < 0 or end <= start:
            raise ValueError('JSON 객체를 찾을 수 없습니다.')
        return json.loads(text[start:end + 1])


def validate_report(report):
    required = ('work_type', 'main_task', 'code_changes', 'purpose', 'test_result')
    if not isinstance(report, dict):
        raise ValueError('AI 응답이 JSON 객체가 아닙니다.')
    for field in required:
        if field not in report:
            raise ValueError(f'AI 보고서 필드 누락: {field}')
    if not isinstance(report['code_changes'], list) or not all(isinstance(v, str) for v in report['code_changes']):
        raise ValueError('code_changes는 문자열 리스트여야 합니다.')
    for field in ('work_type', 'main_task', 'purpose', 'test_result'):
        if not isinstance(report[field], str):
            raise ValueError(f'{field}는 문자열이어야 합니다.')
    if not report['main_task'].strip():
        raise ValueError('main_task가 비어 있습니다.')
    report['wbs_candidates'] = []
    report['new_task_candidate'] = False
    return report


def generate_report(commit):
    short_hash = commit.get('short_hash') or str(commit.get('hash') or '')[:7]
    changed_files = commit.get('files') or []
    if not changed_files:
        print(f'[Git] 변경 파일 없음: {short_hash}')
        return {
            'work_type': '기타', 'main_task': '실제 코드 변경 없음',
            'code_changes': [], 'purpose': '커밋 메시지만으로 개발 목적을 확정할 수 없음',
            'test_result': '실행 여부 확인 필요', 'wbs_candidates': [],
            'new_task_candidate': False, 'author': commit.get('author', ''),
            'commit_hash': commit.get('hash', ''), 'short_hash': short_hash,
            'commit_date': commit.get('date', ''), 'commit_message': commit.get('message', ''),
            'files': [], 'diff': commit.get('diff', ''), 'diff_length': len(commit.get('diff') or ''),
        }

    files = '\n'.join(
        f"- {file.get('path', '')} ({file.get('change_type', '')}, "
        f"+{file.get('insertions', 0)}, -{file.get('deletions', 0)})"
        for file in changed_files
    )
    diff = prepare_diff(commit)
    prompt = f'''너는 소프트웨어 개발 기록을 작성하는 전문 AI야.
Git 커밋 정보와 실제 코드 변경 내용을 분석해서 정확하고 객관적인 개발 보고서를 JSON으로 작성해 줘.

[커밋 정보]
작성자: {commit.get('author', '알 수 없음')}
커밋 일시: {commit.get('date', '알 수 없음')}
커밋 메시지: {commit.get('message', '')}

[변경 파일 목록]
{files}

[실제 코드 변경 내용]
{diff}

[작성 규칙]
1. 실제 코드 변경 내용을 근거로 작성할 것.
2. 코드에서 확인할 수 없는 기능을 만들어내지 말 것.
3. 테스트 실행 여부를 임의로 성공 또는 실패라고 판단하지 말 것.
4. 테스트 실행 정보가 없다면 "실행 여부 확인 필요"라고 작성할 것.
5. 코드 변경이 일부 생략된 경우 확정적인 표현을 피할 것.
6. 한국어로 작성할 것.
7. 작성자의 이름은 커밋 정보와 동일하게 유지할 것.
8. WBS 번호를 임의로 생성하지 말 것.
9. 신규 업무인지 기존 업무인지 임의로 확정하지 말 것.

반드시 다음 JSON 형식으로만 응답해 줘.
{{
  "work_type": "Backend, Frontend, RAG, Test, Config, 기타 중 하나",
  "main_task": "주요 작업 요약",
  "code_changes": ["구체적인 코드 변경 내용 1", "구체적인 코드 변경 내용 2"],
  "purpose": "개발 목적",
  "test_result": "테스트 결과 또는 실행 여부 확인 필요"
}}
JSON 이외의 설명이나 Markdown 코드 블록은 출력하지 마.'''

    last_error = None
    for attempt in range(1, MAX_ATTEMPTS + 1):
        try:
            print(f'[Ollama] AI 분석 시작: {short_hash} ({attempt}/{MAX_ATTEMPTS})')
            response = requests.post(
                OLLAMA_URL,
                json={
                    'model': MODEL_NAME, 'prompt': prompt, 'stream': False,
                    'format': 'json',
                    'options': {'temperature': 0.1, 'num_ctx': 8192, 'num_predict': 1200},
                },
                timeout=TIMEOUT,
            )
            response.raise_for_status()
            result = response.json()
            raw_report = result.get('response', '')
            if not isinstance(raw_report, str) or not raw_report.strip():
                raise ValueError('Ollama가 빈 응답을 반환했습니다.')
            report = validate_report(parse_json_response(raw_report))
            report.update({
                'author': commit.get('author', ''),
                'commit_hash': commit.get('hash', ''),
                'short_hash': short_hash,
                'commit_date': commit.get('date', ''),
                'commit_message': commit.get('message', ''),
                'files': [
                    {'path': f.get('path', ''), 'change_type': f.get('change_type', ''),
                     'insertions': f.get('insertions', 0), 'deletions': f.get('deletions', 0)}
                    for f in changed_files
                ],
                'diff': commit.get('diff', ''),
                'diff_length': len(commit.get('diff') or ''),
            })
            print(f'[Ollama] AI 분석 완료: {short_hash}')
            return report
        except (requests.exceptions.RequestException, ValueError, TypeError, KeyError) as exc:
            last_error = exc
            print(f'[Ollama 오류] {short_hash} ({attempt}/{MAX_ATTEMPTS}): {type(exc).__name__}: {exc}')
            if attempt < MAX_ATTEMPTS:
                time.sleep(2)
    raise RuntimeError(f'{short_hash}: Ollama 분석 {MAX_ATTEMPTS}회 실패. 마지막 오류: {last_error}') from last_error
