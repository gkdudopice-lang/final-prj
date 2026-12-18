"""Google Sheets integration test on a disposable COPY of 'AI 개발 로그'.

Does NOT touch MySQL, schema snapshots, or the original worksheet.
Default: --dry-run (read-only). --write-copy creates and edits a COPY only.
"""
import argparse
from datetime import date, timedelta
from zoneinfo import ZoneInfo
from datetime import datetime

from google_sheets import get_spreadsheet

SOURCE = "AI 개발 로그"
PREFIX = "DB통합테스트 "
TEST_ID = "DB-INTEGRATION-TEST-ONLY"
HEADERS = ['WBS 순번','구분','중요도','현황','설명','목표 명','link','담당자',
           '시작일','종료일','소요일수','개발 기록 (AI 요약)',
           '커밋 SHA','변경 파일','테스트 결과','검토 상태']


def day_value(s):
    s = str(s).strip()
    if len(s) >= 10:
        try:
            return date.fromisoformat(s[:10])
        except ValueError:
            return None
    return None


def inspect(ws):
    if ws.row_values(4)[:16] != HEADERS:
        raise RuntimeError("헤더 A4:P4 불일치. 중단")
    records = ws.get(f"A5:P{ws.row_count}")
    titles = []
    for i, raw in enumerate(records, 5):
        row = (raw + [""] * 16)[:16]
        if row[0].strip().isdigit() and not row[4].strip() and not row[12].strip():
            titles.append((i, row[0].strip(), row[1].strip()))
    db = [x for x in titles if x[2] == "DATABASE"]
    if len(db) != 1:
        raise RuntimeError(f"DATABASE 제목 후보 {len(db)}개 (1개 필요)")
    db_row, section, _ = db[0]
    following = [r for r, _, _ in titles if r > db_row]
    if not following:
        raise RuntimeError("DATABASE 뒤의 다음 제목을 찾지 못함")
    insert_at = min(following)
    sha_count = sum(bool((r + [""] * 16)[12].strip()) for r in records)
    return {"db_row": db_row, "section": section, "insert_at": insert_at,
            "titles": titles, "sha_count": sha_count}


def gantt_dates(ws):
    cells = ws.row_values(4)
    result = []
    for index, raw in enumerate(cells[16:], 17):
        if not str(raw).strip():
            break
        d = day_value(raw)
        if d is None:
            raise RuntimeError(f"간트 헤더 {index}열 날짜가 올바르지 않음: {raw!r}")
        if result and d != result[-1][1] + timedelta(days=1):
            raise RuntimeError("간트 날짜가 연속되지 않음")
        result.append((index, d))
    if not result:
        raise RuntimeError("Q4 이후 간트 날짜 헤더 없음")
    return result


def col_letter(n):
    result = ""
    while n:
        n, digit = divmod(n - 1, 26)
        result = chr(65 + digit) + result
    return result


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--write-copy", action="store_true", help="복사본에만 쓰기")
    args = ap.parse_args()

    book = get_spreadsheet()
    original = book.worksheet(SOURCE)
    before = inspect(original)
    dates = gantt_dates(original)
    print(f"[원본 확인] sheetId={original.id} / Git SHA {before['sha_count']}개")
    print(f"[DATABASE] 제목 {before['db_row']}행, 삽입 예정 {before['insert_at']}행")
    print(f"[간트] {dates[0][1]} ~ {dates[-1][1]}")
    if not args.write_copy:
        print("[읽기 전용] 시트 변경 없음. 복사본 통합 테스트: --write-copy")
        return

    # Always use a synthetic date: day after the last existing Gantt date.
    test_day = dates[-1][1] + timedelta(days=1)
    test_name = PREFIX + datetime.now(ZoneInfo("Asia/Seoul")).strftime("%Y%m%d_%H%M%S")
    test_ws = book.duplicate_sheet(original.id, new_sheet_name=test_name)
    print(f"[복사본 생성] {test_name} / sheetId={test_ws.id}")
    try:
        state = inspect(test_ws)
        if state["sha_count"] != before["sha_count"]:
            raise RuntimeError("복사본 Git SHA 개수가 원본과 다름")
        insertion = state["insert_at"]
        section = state["section"]
        # This test is designed for the current empty DATABASE section.
        if insertion != state["db_row"] + 1:
            raise RuntimeError("DATABASE 구간이 비어 있지 않음. 자동 번호 결정 필요")
        row = [f"{section}-1", "DATABASE", "", "테스트", "가상 컬럼 추가 (테스트 전용)",
               "Google Sheets 복사본 통합 테스트", "", "", test_day.isoformat(),
               test_day.isoformat(), 1, f"기록 ID: {TEST_ID}\n실제 DB 변경 없음",
               "", "chat_room", "모의 테스트", "테스트 전용"]
        test_ws.insert_rows([row], row=insertion, value_input_option="RAW",
                            inherit_from_before=True)

        # Format only the inserted row, not category headings.
        book.batch_update({"requests": [{
            "repeatCell": {
                "range": {"sheetId": test_ws.id, "startRowIndex": insertion - 1,
                          "endRowIndex": insertion, "startColumnIndex": 0, "endColumnIndex": 16},
                "cell": {"userEnteredFormat": {"backgroundColor": {
                    "red": 1, "green": 1, "blue": 1}}},
                "fields": "userEnteredFormat.backgroundColor"
            }
        }]})

        # Extend Gantt header only on the copy.
        target_col = dates[-1][0] + 1
        if target_col > test_ws.col_count:
            test_ws.add_cols(target_col - test_ws.col_count)
        target_letter = col_letter(target_col)
        test_ws.update(f"{target_letter}4", [[test_day.isoformat()]],
                       value_input_option="RAW")
        book.batch_update({"requests": [{
            "repeatCell": {
                "range": {"sheetId": test_ws.id, "startRowIndex": insertion - 1,
                          "endRowIndex": insertion,
                          "startColumnIndex": target_col - 1, "endColumnIndex": target_col},
                "cell": {"userEnteredFormat": {"backgroundColor": {
                    "red": 0.36, "green": 0.74, "blue": 0.45}}},
                "fields": "userEnteredFormat.backgroundColor"
            }
        }]})

        # Read back actual values, and verify original remains unchanged.
        new_state = inspect(test_ws)
        original_after = inspect(original)
        inserted = test_ws.row_values(insertion)
        header = test_ws.acell(f"{target_letter}4").value
        assert inserted[0] == f"{section}-1" and inserted[1] == "DATABASE"
        assert TEST_ID in inserted[11]
        assert header == test_day.isoformat()
        assert new_state["sha_count"] == before["sha_count"]
        assert original_after == before
        assert original.acell(f"{target_letter}4").value in ("", None)
        assert any(r == insertion + 1 and name == "BACKEND"
                   for r, _, name in new_state["titles"])
        print("[통과] 복사본 DATABASE 작업 삽입, BACKEND 이동, Git SHA 보존")
        print(f"[통과] 복사본 간트 {target_letter}4={header}, {target_letter}{insertion} 색상 요청")
        print("[통과] 원본 구조 및 날짜 헤더 유지")
        print(f"[확인] Google Sheets에서 '{test_name}' 탭을 확인하세요.")
        print("[안내] 테스트 복사본은 자동 삭제하지 않습니다.")
    except Exception as exc:
        print(f"[실패] 테스트 복사본 '{test_name}'을 확인하세요: {exc}")
        print("[안전] 원본에는 쓰기 작업을 하지 않았습니다.")
        raise


if __name__ == "__main__":
    main()
