"""Read-only test: inspect recent Git commits, ask Ollama for a report, print new WBS proposals."""
from pathlib import Path
import sys

from git import Repo
from ai.report_generator import generate_report
from ai.wbs_generator import generate_wbs_proposal

PROJECT_PATH = Path(__file__).resolve().parent.parent
LIMIT = 10


def collect_commits(limit=LIMIT):
    repo = Repo(PROJECT_PATH)
    commits = []
    for commit in repo.iter_commits('--all'):
        if len(commit.parents) != 1:
            continue
        parent = commit.parents[0]
        files = []
        patches = []
        for change in parent.diff(commit, create_patch=True):
            path = change.b_path or change.a_path
            if not path:
                continue
            patch = change.diff.decode('utf-8', errors='replace') if isinstance(change.diff, bytes) else str(change.diff or '')
            files.append({'path': path, 'change_type': change.change_type})
            patches.append(f'===== FILE: {path} =====\n{patch}')
        commits.append({
            'hash': commit.hexsha,
            'short_hash': commit.hexsha[:7],
            'author': commit.author.name,
            'date': commit.committed_datetime.isoformat(),
            'message': commit.message.strip(),
            'files': files,
            'diff': '\n'.join(patches),
        })
        if len(commits) >= limit:
            break
    return commits


def main():
    commits = collect_commits()
    print(f'Git 커밋 {len(commits)}개 분석 / 기존 WBS 조회 없음 / 시트 쓰기 없음')
    for i, commit in enumerate(commits, 1):
        print(f'\n[{i}/{len(commits)}] {commit["short_hash"]} {commit["message"].splitlines()[0]}')
        report = generate_report(commit)
        proposal = generate_wbs_proposal(report)
        for key in ('구분', '설명', '목표 명', '담당자', '커밋 SHA', '상태'):
            print(f'{key}: {proposal[key]}')
    print('\n테스트 완료. Google Sheets는 수정하지 않았습니다.')


if __name__ == '__main__':
    main()
