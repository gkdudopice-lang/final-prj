"""Run Git -> Ollama -> WBS sections -> Gantt timeline. Preview by default."""
import argparse
import re
from ai.wbs_generator import generate_wbs_proposal
from ai_wbs_sheet import preview, write_new_sheet, get_existing_shas, rebuild_existing
from google_sheets import get_spreadsheet
from report_cache import get_cached_report
from test_ai_wbs_generation import collect_commits


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--limit',type=int,default=10)
    parser.add_argument('--write',action='store_true')
    parser.add_argument('--rebuild-existing',action='store_true',help='기존 기록 재분류 및 간트 생성')
    args=parser.parse_args()
    if args.limit<1: parser.error('--limit >= 1 필요')
    if args.rebuild_existing:
        if args.write: rebuild_existing(get_spreadsheet)
        else: print('[미리보기] --rebuild-existing --write 실행 시 기존 커밋을 대분류별로 재정렬하고 간트를 생성합니다. 실행 전 자동 백업합니다.')
        return
    existing=get_existing_shas(get_spreadsheet)
    print(f'[기존 기록] {len(existing)}개')
    seen=set(existing); proposals=[]
    for commit in collect_commits(args.limit):
        sha=str(commit.get('hash') or commit.get('commit_hash') or '').lower().strip()
        if not re.fullmatch('[0-9a-f]{40}',sha): raise RuntimeError('잘못된 SHA: '+sha)
        if sha in seen:
            print('[중복 제외]',sha[:7]);continue
        report=get_cached_report(commit)
        if not isinstance(report,dict): raise RuntimeError('AI 분석 실패: '+sha[:7])
        proposal=generate_wbs_proposal(report,commit)
        if proposal is None:
            print('[변경 파일 없음]',sha[:7]);continue
        proposal['커밋 SHA']=sha
        proposal['커밋 일시']=commit.get('date','')
        if not proposal.get('변경 파일'):
            proposal['변경 파일']=', '.join(f.get('path','') for f in commit.get('files',[]) if f.get('path'))
        proposals.append(proposal);seen.add(sha)
    preview(proposals)
    if args.write:
        if proposals: write_new_sheet(proposals,get_spreadsheet)
        else: print('[기록] 신규 기록 없음. 기존 간트 갱신은 --rebuild-existing --write 사용')
    else: print('[미리보기] 시트 변경 없음. 적용하려면 --write')

if __name__=='__main__': main()
