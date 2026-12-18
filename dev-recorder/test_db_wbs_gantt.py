"""Offline tests for db_wbs_tracker_gantt.py. No network, MySQL, Sheets or cache writes.
Place next to db_wbs_tracker.py; run: python test_db_wbs_gantt.py
"""
import copy
import importlib.util
import sys
import types
from pathlib import Path
from unittest.mock import patch

# Import test subject without requiring DB / Sheets packages to be installed.
if 'pymysql' not in sys.modules:
    try:
        import pymysql
    except ImportError:
        sys.modules['pymysql'] = types.ModuleType('pymysql')
try:
    from dotenv import load_dotenv
except ImportError:
    dotenv = types.ModuleType('dotenv')
    dotenv.load_dotenv = lambda *a, **k: None
    sys.modules['dotenv'] = dotenv

def col_name(n):
    s = ''
    while n:
        n, r = divmod(n-1, 26)
        s = chr(65+r) + s
    return s

def rowcol_to_a1(r, c):
    return f'{col_name(c)}{r}'

gspread = types.ModuleType('gspread')
utils = types.ModuleType('gspread.utils')
utils.rowcol_to_a1 = rowcol_to_a1
gspread.utils = utils
sys.modules['gspread'] = gspread
sys.modules['gspread.utils'] = utils

source = Path(__file__).resolve().parent / 'db_wbs_tracker.py'
spec = importlib.util.spec_from_file_location('tracker_gantt_under_test', source)
tracker = importlib.util.module_from_spec(spec)
spec.loader.exec_module(tracker)

class FakeSheet:
    id = 241570197
    row_count = 872
    col_count = 195

    def __init__(self):
        # Actual observed structure: 8th row DATABASE; 9th row BACKEND.
        self.data = [
            [],  # blank row 5, headings begin at row 6
            ['1','주제 및 요구사항'],
            ['2','스토리보드'],
            ['3','DATABASE'],
            ['4','BACKEND'],
            ['4-1','BACKEND','','','JWT 기능'],
            ['5','FRONTEND'],
            ['5-1','FRONTEND','','','채팅 기능','','','','','','','Git 기록','a'*40],
        ]
        self.header = tracker.HEADERS + ['2026-12-15','2026-12-16']
        self.insertions = []
        self.updates = []
        self.cols_added = 0

    def row_values(self, row):
        assert row == 4
        return list(self.header)

    def get(self, rng):
        assert rng.startswith('A5:P')
        return copy.deepcopy(self.data)

    def insert_rows(self, rows, row, value_input_option, inherit_from_before):
        assert value_input_option == 'RAW'
        self.insertions.append((row, copy.deepcopy(rows)))
        self.data[row-5:row-5] = copy.deepcopy(rows)

    def update(self, rng, values, value_input_option):
        self.updates.append((rng, copy.deepcopy(values)))
        if rng == 'S4:T4':
            self.header += list(values[0])

    def add_cols(self, count):
        self.cols_added += count
        self.col_count += count

class FakeBook:
    def __init__(self):
        self.ws = FakeSheet()
        self.backups = []
        self.requests = []
    def worksheet(self, name):
        assert name == 'AI 개발 로그'
        return self.ws
    def duplicate_sheet(self, sheet_id, new_sheet_name):
        self.backups.append((sheet_id, new_sheet_name))
    def batch_update(self, body):
        self.requests.extend(copy.deepcopy(body['requests']))

fake_module = types.ModuleType('google_sheets')
book = FakeBook()
fake_module.get_spreadsheet = lambda: book

before = {'database':'final_prj', 'columns':[{'TABLE_NAME':'chat_room','COLUMN_NAME':'room_id','COLUMN_TYPE':'varchar(36)'}], 'indexes':[]}
after = copy.deepcopy(before)
after['columns'].append({'TABLE_NAME':'chat_room','COLUMN_NAME':'virtual_test_col','COLUMN_TYPE':'varchar(50)'})
changes = tracker.diff(before, after)
assert len(changes) == 1
print('[1/5 통과] 가상 DB 컬럼 추가 감지')

with patch.dict(sys.modules, {'google_sheets':fake_module}):
    assert tracker.append_sheet(changes, '2026-12-18') == 1
    assert book.ws.insertions[0][0] == 9
    assert book.ws.insertions[0][1][0][0] == '3-1'
    assert book.ws.data[5][0] == '4'
    assert book.ws.data[6][0] == '4-1'
    print('[2/5 통과] 9행 앞 DATABASE 3-1 삽입 / BACKEND 보존')

    assert book.ws.updates == [('S4:T4', [['2026-12-17','2026-12-18']])], book.ws.updates
    assert book.ws.header[16:20] == ['2026-12-15','2026-12-16','2026-12-17','2026-12-18']
    assert any(req.get('repeatCell',{}).get('range',{}).get('startColumnIndex') == 19
               and req['repeatCell']['range']['startRowIndex'] == 8
               for req in book.requests), 'T9 간트 색칠 요청 누락'
    print('[3/5 통과] S4:T4 날짜 확장 / T9 간트 색칠 요청')

    assert len(book.backups) == 1
    assert tracker.append_sheet(changes, '2026-12-18') == 0
    assert len(book.backups) == 1 and len(book.ws.insertions) == 1
    print('[4/5 통과] 백업 요청 및 중복 방지')

    # Unsafe Gantt header must fail before any write or backup.
    unsafe = FakeBook()
    unsafe.ws.header = tracker.HEADERS + ['2026-12-15', '2026-12-17']
    fake_module.get_spreadsheet = lambda: unsafe
    try:
        tracker.append_sheet(changes, '2026-12-18')
        raise AssertionError('불연속 날짜에서 중단되지 않음')
    except RuntimeError as exc:
        assert '연속된 날짜' in str(exc), str(exc)
    assert not unsafe.backups and not unsafe.ws.insertions and not unsafe.ws.updates
    print('[5/5 통과] 비정상 간트 헤더 시 기록 전 안전 중단')

print('\n[전체 통과] 실제 MySQL/Google Sheets/스냅샷을 변경하지 않았습니다.')
