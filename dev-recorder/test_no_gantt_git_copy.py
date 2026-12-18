"""Append Git records to a NEW copy of the already Gantt-free worksheet only.

Usage: python test_no_gantt_git_copy.py --limit 100
       python test_no_gantt_git_copy.py --limit 100 --write-copy
"""
import argparse
import hashlib
import json
from datetime import datetime
from zoneinfo import ZoneInfo
from google_sheets import get_spreadsheet
from ai_wbs_sheet import SHEET_NAME, HEADERS, _records, _heading_positions, get_existing_keys, write_new_sheet
from test_git_wbs_live_copy import gather, count_by_key

SOURCE = '개발로그개편테스트 20261218_134457'

def snapshot(ws):
    data = ws.get(f'A1:P{ws.row_count}', value_render_option='FORMULA')
    return hashlib.sha256(json.dumps(data, ensure_ascii=False).encode()).hexdigest()

class CopyOnlyBook:
    def __init__(self, book, copy):
        self.book, self.copy = book, copy
    def worksheet(self, name):
        if name != SHEET_NAME: raise RuntimeError('예상하지 못한 탭 접근')
        return self.copy
    def duplicate_sheet(self, sheet_id, **kwargs):
        if sheet_id != self.copy.id: raise RuntimeError('테스트 복사본 이외의 백업 시도 차단')
        return self.book.duplicate_sheet(sheet_id, **kwargs)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--limit', type=int, default=100)
    ap.add_argument('--write-copy', action='store_true')
    args = ap.parse_args()
    if args.limit < 1: ap.error('--limit >= 1 필요')
    book = get_spreadsheet()
    source = book.worksheet(SOURCE)
    original = book.worksheet(SHEET_NAME)
    if source.col_count != 16: raise RuntimeError('테스트 원본이 16열이 아닙니다.')
    if source.row_values(4)[:16] != HEADERS: raise RuntimeError('헤더 불일치')
    original_hash, source_hash = snapshot(original), snapshot(source)
    old_counts = count_by_key(source)
    old_headings = _heading_positions(_records(source))
    proposals = gather(args.limit, set(old_counts))
    expected = {(p['커밋 SHA'].lower(), p['구분']) for p in proposals}
    if len(expected) != len(proposals): raise RuntimeError('신규 후보 중복 발생')
    print(f'[간트 없는 기준 탭] {SOURCE} / 기존 Git 기록 {sum(old_counts.values())}개')
    print(f'[신규 후보] {len(proposals)}개 / 커밋 조회 {args.limit}개')
    if not args.write_copy:
        print('[읽기 전용] 변경 없음. --write-copy로 테스트 복사본에만 기록')
        return
    if not proposals:
        print('[중단] 신규 기록 없음'); return
    name = '개발로그82건테스트 ' + datetime.now(ZoneInfo('Asia/Seoul')).strftime('%Y%m%d_%H%M%S')
    copy = book.duplicate_sheet(source.id, new_sheet_name=name)
    print(f'[테스트 복사본 생성] {name} / sheetId={copy.id}')
    try:
        write_new_sheet(proposals, lambda: CopyOnlyBook(book, copy))
        counts = count_by_key(copy)
        for key, value in old_counts.items():
            if counts.get(key) != value: raise AssertionError(f'기존 Git 기록 변경: {key}')
        for key in expected:
            if counts.get(key, 0) != old_counts.get(key, 0) + 1:
                raise AssertionError(f'신규 기록 누락/중복: {key}')
        if set(_heading_positions(_records(copy))) != set(old_headings):
            raise AssertionError('대분류 손상')
        if copy.col_count != 16: raise AssertionError('간트 열이 다시 생김')
        if snapshot(source) != source_hash or snapshot(original) != original_hash:
            raise AssertionError('원본 또는 간트 없는 기준 탭 변경 감지')
        print(f'[통과] 신규 개발 기록 {len(expected)}개 추가, 기존 Git 기록 유지, 16열 유지')
        print('[통과] 기존 AI 개발 로그 원본 및 간트 없는 기준 탭 변경 없음')
        print(f'[확인] Google Sheets 탭: {name}')
        print('[주의] 수동 기록의 모든 서식/병합은 화면에서 별도 확인 필요')
    except Exception:
        print(f'[실패] 테스트 복사본 {name} 확인 필요. 원본에는 기록하지 않았습니다.')
        raise

if __name__ == '__main__': main()
