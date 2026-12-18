"""Safe offline test: never connects to MySQL or Google Sheets.
Place beside db_wbs_tracker.py, run: python test_db_wbs_tracker.py
"""
import copy
import sys
import types
from unittest.mock import patch

try:
    import pymysql
except ModuleNotFoundError:
    sys.modules["pymysql"] = types.ModuleType("pymysql")

import db_wbs_tracker as tracker


def row(*items):
    return list(items) + [''] * (16 - len(items))


class FakeWorksheet:
    id = 123
    row_count = 30

    def __init__(self):
        self.data = [
            row('1', '주제 및 요구사항'),
            row('1-1', '주제 및 요구사항', '', '', '프로젝트 주제 선정'),
            row('2', '스토리보드'),
            row('3', 'DATABASE'),
            row('3-1', 'DATABASE', '', '', '기존 DB 설계'),
            row('4', 'BACKEND'),
            row('4-1', 'BACKEND', '', '', 'JWT 인증 구현'),
            row('5', 'FRONTEND'),
        ]
        self.insertions = []

    def row_values(self, index):
        assert index == 4
        return tracker.HEADERS

    def get(self, a1):
        assert a1.startswith('A5:P')
        return copy.deepcopy(self.data)

    def insert_rows(self, rows, row, value_input_option, inherit_from_before):
        self.insertions.append((row, rows))
        self.data[row - 5:row - 5] = rows


class FakeBook:
    def __init__(self):
        self.ws = FakeWorksheet()
        self.backups = []
        self.format_calls = []

    def worksheet(self, name):
        assert name == 'AI 개발 로그'
        return self.ws

    def duplicate_sheet(self, sheet_id, new_sheet_name):
        self.backups.append((sheet_id, new_sheet_name))

    def batch_update(self, request):
        self.format_calls.append(request)


def main():
    # Synthetic schema: never write to the real database.
    before = {
        'database': 'final_prj',
        'columns': [{'TABLE_NAME': 'chat_room', 'COLUMN_NAME': 'room_id', 'COLUMN_TYPE': 'varchar(36)'}],
        'indexes': [],
    }
    after = copy.deepcopy(before)
    after['columns'].append({'TABLE_NAME': 'chat_room', 'COLUMN_NAME': 'test_virtual_column', 'COLUMN_TYPE': 'varchar(50)'})
    changes = tracker.diff(before, after)
    assert len(changes) == 1, changes
    assert changes[0]['description'] == 'chat_room: 컬럼 test_virtual_column 추가'
    assert tracker.diff(after, after) == []
    print('[1/3 통과] 가상 컬럼 추가 감지 / 동일 스키마 중복 감지 없음')

    fake = FakeBook()
    fake_module = types.ModuleType('google_sheets')
    fake_module.get_spreadsheet = lambda: fake
    with patch.dict(sys.modules, {'google_sheets': fake_module}):
        count = tracker.append_sheet(changes, '2099-01-01')
        assert count == 1
        assert len(fake.backups) == 1
        assert len(fake.ws.insertions) == 1
        insert_row, inserted = fake.ws.insertions[0]
        assert insert_row == 10, f'삽입 위치가 DATABASE 다음 섹션 전이 아님: {insert_row}'
        assert inserted[0][0] == '3-2'
        assert inserted[0][1] == 'DATABASE'
        assert inserted[0][8:11] == ['2099-01-01', '2099-01-01', 1]
        assert fake.ws.data[6][0] == '4'  # BACKEND heading remains intact
        print('[2/3 통과] DATABASE 아래에 3-2 추가 / BACKEND 제목 유지 / 백업 요청')

        second = tracker.append_sheet(changes, '2099-01-01')
        assert second == 0
        assert len(fake.ws.insertions) == 1
        assert len(fake.backups) == 1
        print('[3/3 통과] 동일 변경 기록 중복 방지')

    print('\n[전체 통과] 실제 MySQL, Google Sheets, 스냅샷은 변경하지 않았습니다.')
    print('[주의] 실제 Google Sheets의 제목/병합/간트 구조 검증은 별도로 필요합니다.')


if __name__ == '__main__':
    main()
