"""Git/Ollama -> category-specific WBS entries. Preview by default."""
import argparse
import re
from ai.wbs_generator import generate_wbs_proposals
from ai_wbs_sheet import preview, write_new_sheet, get_existing_keys
from google_sheets import get_spreadsheet
from report_cache import get_cached_report
from test_ai_wbs_generation import collect_commits

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--limit', type=int, default=100)
    parser.add_argument('--write', action='store_true')
    parser.add_argument('--rebuild-existing', action='store_true')
    args = parser.parse_args()
    if args.limit < 1:
        parser.error('--limit >= 1 필요')
    if args.rebuild_existing:
        parser.error('기존 전체 재구성은 DATABASE/수동 기록 보호를 위해 지원하지 않습니다.')
    existing = get_existing_keys(get_spreadsheet)
    print(f'[기존 분야별 기록] {len(existing)}개')
    seen = set(existing)
    proposals = []
    for commit in collect_commits(args.limit):
        sha = str(commit.get('hash') or commit.get('commit_hash') or '').lower().strip()
        if not re.fullmatch(r'[0-9a-f]{40}', sha):
            raise RuntimeError('잘못된 SHA: ' + sha)
        # Skip Ollama when all categories of this commit are already recorded.
        from ai.wbs_generator import classify
        cats = {classify(f.get('path', '')) for f in commit.get('files', []) if isinstance(f, dict) and f.get('path')}
        if cats and all((sha, cat) in seen for cat in cats):
            print('[중복 제외]', sha[:7]); continue
        report = get_cached_report(commit)
        if not isinstance(report, dict):
            raise RuntimeError('AI 분석 실패: ' + sha[:7])
        for proposal in generate_wbs_proposals(report, commit):
            category = proposal['구분']
            key = (sha, category)
            if key in seen:
                print('[분야 중복 제외]', sha[:7], category)
                continue
            proposals.append(proposal)
            seen.add(key)
    preview(proposals)
    if args.write:
        if proposals:
            write_new_sheet(proposals, get_spreadsheet)
        else:
            print('[기록] 신규 기록 없음')
    else:
        print('[미리보기] Google Sheets 변경 없음. 기록하려면 --write')

if __name__ == '__main__':
    main()
