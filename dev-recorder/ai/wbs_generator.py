"""Generate new WBS task proposals from Git/Ollama reports, without reading old WBS rows."""
from pathlib import Path
import re


def _paths(report):
    result = []
    for f in report.get('files', []):
        if isinstance(f, str):
            p = f
        elif isinstance(f, dict):
            p = f.get('path') or f.get('file_path') or f.get('filename') or f.get('new_path') or ''
        else:
            p = ''
        if p and p not in result:
            result.append(p)
    return result


def _category(paths, report):
    categories = set()
    for p in paths:
        s = p.replace('\\', '/').lower()
        if s.startswith('frontend/'):
            categories.add('Frontend')
        elif s.startswith('backend/'):
            categories.add('Backend')
        elif s.startswith('rag/'):
            categories.add('RAG')
        elif '/test/' in s or s.endswith('.test.js'):
            categories.add('Test')
        else:
            categories.add('기타')
    if not categories:
        categories.add(str(report.get('work_type') or report.get('task_type') or '기타'))
    return ', '.join(sorted(categories))


def generate_wbs_proposal(report, commit=None):
    """Git 커밋과 AI 분석 결과를 이용해 WBS 후보 생성."""

    commit = commit or {}

    if not isinstance(report, dict):
        print("[WBS 오류] AI 분석 결과가 없습니다.")
        return None

    paths = _paths(report)

    if not paths:
        return None

    message = str(
        report.get('commit_message')
        or commit.get('message')
        or ''
    ).strip()

    task = str(report.get('main_task') or '').strip()

    if not task or task == '실제 코드 변경 없음':
        task = message or '작업 내용 확인 필요'

    purpose = str(
        report.get('purpose')
        or report.get('development_purpose')
        or ''
    ).strip()

    # AI가 생성한 담당자가 아닌 Git 커밋 작성자 우선
    author = str(
        commit.get('author')
        or commit.get('author_name')
        or '미확인'
    ).strip()

    return {
        '구분': _category(paths, report),
        '설명': task,
        '목표 명': purpose or task,
        '담당자': '',
        '커밋 SHA': str(
            commit.get('hash')
            or commit.get('commit_hash')
            or report.get('commit_hash')
            or ''
        ),
        '커밋 일시': str(
            commit.get('date')
            or commit.get('commit_date')
            or report.get('commit_date')
            or ''
        ),
        '변경 파일': ', '.join(paths),
        '테스트 결과': str(report.get('test_result') or '미확인'),
        '상태': 'WBS 생성 후보',
        'WBS 순번': '',
    }