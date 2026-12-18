"""Offline tests: python test_git_wbs_fix.py"""
import sys, types
sys.modules.setdefault("gspread", types.ModuleType("gspread"))
sys.modules.setdefault("gspread.utils", types.ModuleType("gspread.utils"))
sys.modules["gspread.utils"].rowcol_to_a1 = lambda r,c: f"R{r}C{c}"
from ai.wbs_generator import generate_wbs_proposals
from ai_wbs_sheet import _heading_positions, _proposal_row, _timeline_plan
from datetime import date

commit = {'hash':'a'*40, 'date':'2026-12-18T10:00:00+09:00', 'message':'WebSocket 분리', 'files':[{'path':'backend/src/ChatService.java'}, {'path':'frontend/src/Chatting.js'}]}
report = {'main_task':'WebSocket 분리', 'files':[{'path':'README.md'}]}
items = generate_wbs_proposals(report, commit)
assert len(items) == 2, items
assert {x['구분'] for x in items} == {'BACKEND','FRONTEND'}
assert all(x['커밋 SHA']=='a'*40 for x in items)
assert all('README.md' not in x['변경 파일'] for x in items)
assert all(_proposal_row(x)[12]=='a'*40 for x in items)
records = [(5+i, [str(i+1), category]+['']*14) for i,category in enumerate(['주제 및 요구사항','스토리보드','DATABASE','BACKEND','FRONTEND','RAG / AI','TEST','기타'])]
assert len(_heading_positions(records)) == 8
class FakeWS:
    def row_values(self, row): return ['']*16 + ['2026-12-15','2026-12-16']
old, ext = _timeline_plan(FakeWS(), [date(2026,12,18)])
assert len(old)==2 and [x.isoformat() for x in ext] == ['2026-12-17','2026-12-18']
print('[통과] Git 변경 파일 기반 혼합 커밋 분리 / WBS 분류 / 제목 탐색 / 간트 날짜 계획')
