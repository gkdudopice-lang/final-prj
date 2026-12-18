"""Create one WBS proposal per category, grounded in actual Git paths."""
from pathlib import PurePosixPath

CATEGORIES = ('BACKEND', 'FRONTEND', 'RAG / AI', 'TEST', 'DATABASE', '기타')

def classify(path):
    p = str(path).replace('\\', '/').lower().lstrip('./')
    name = PurePosixPath(p).name
    if '/test/' in '/' + p or '/tests/' in '/' + p or name.endswith(('.test.js', '.test.jsx', '.spec.js', '.spec.jsx', '_test.py')):
        return 'TEST'
    if p.startswith('backend/'):
        return 'BACKEND'
    if p.startswith('frontend/'):
        return 'FRONTEND'
    if p.startswith('rag/'):
        return 'RAG / AI'
    if p.startswith(('database/', 'db/', 'migrations/')) or name.endswith('.sql'):
        return 'DATABASE'
    return '기타'

def generate_wbs_proposals(report, commit=None):
    if not isinstance(report, dict):
        raise ValueError('AI 분석 결과가 딕셔너리가 아닙니다.')
    commit = commit or {}
    paths = []
    # Never let an AI-generated files list override the actual Git diff.
    for f in commit.get('files', []):
        path = f if isinstance(f, str) else (f.get('path') or f.get('file_path') or f.get('new_path') or '') if isinstance(f, dict) else ''
        if path and path not in paths:
            paths.append(path)
    if not paths:
        return []
    groups = {}
    for path in paths:
        groups.setdefault(classify(path), []).append(path)
    message = str(report.get('commit_message') or commit.get('message') or '').strip().splitlines()[0]
    task = str(report.get('main_task') or '').strip()
    if not task or task == '실제 코드 변경 없음':
        task = message or '작업 내용 확인 필요'
    purpose = str(report.get('purpose') or report.get('development_purpose') or '').strip()
    sha = str(commit.get('hash') or commit.get('commit_hash') or report.get('commit_hash') or '')
    day = str(commit.get('date') or commit.get('commit_date') or report.get('commit_date') or '')
    result = []
    for category, files in groups.items():
        result.append({
            '구분': category,
            '설명': f'[{category}] {task}',
            '목표 명': purpose or task,
            '담당자': str(commit.get('author') or commit.get('author_name') or ''),
            '커밋 SHA': sha, '커밋 일시': day,
            '변경 파일': ', '.join(files),
            '테스트 결과': str(report.get('test_result') or '미확인'),
            '상태': '검토 필요',
        })
    return result

def generate_wbs_proposal(report, commit=None):
    """Legacy single-proposal API; new recorder uses plural function."""
    proposals = generate_wbs_proposals(report, commit)
    return proposals[0] if proposals else None
