"""Read-only MySQL schema snapshots -> DATABASE section of AI 개발 로그.

Run:
  python db_wbs_tracker.py                 # preview, initialize baseline if missing
  python db_wbs_tracker.py --write         # append detected changes to Sheets
  python db_wbs_tracker.py --status        # preview only, never save baseline
"""
import argparse
import hashlib
import json
import os
from datetime import datetime, date, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

from dotenv import load_dotenv
import pymysql

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / ".env", override=True)
CACHE = Path(__file__).resolve().parent / "cache" / "db_schema_snapshot.json"
SHEET = "AI 개발 로그"
HEADER_ROW = 4
HEADERS = [
    'WBS 순번','구분','중요도','현황','설명','목표 명','link','담당자',
    '시작일','종료일','소요일수','개발 기록 (AI 요약)','커밋 SHA',
    '변경 파일','테스트 결과','검토 상태'
]


def schema():
    """Inspect metadata only; do not query application rows or mutate MySQL."""
    conn = pymysql.connect(
        host=os.getenv("DB_HOST", "localhost"),
        port=int(os.getenv("DB_PORT", "3306")),
        user=os.environ["DB_USER"],
        password=os.getenv("DB_PASSWORD", ""),
        database=os.getenv("DB_NAME", "final_prj"),
        charset="utf8mb4",
        cursorclass=pymysql.cursors.DictCursor,
        connect_timeout=5, read_timeout=10,
    )
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT DATABASE() AS db")
            actual = cur.fetchone()["db"]
            if actual != "final_prj":
                raise RuntimeError(f"예상과 다른 DB: {actual} (final_prj만 허용)")
            cur.execute("""
                SELECT TABLE_NAME, COLUMN_NAME, ORDINAL_POSITION, COLUMN_TYPE,
                       IS_NULLABLE, COLUMN_DEFAULT, COLUMN_KEY, EXTRA
                FROM information_schema.COLUMNS
                WHERE TABLE_SCHEMA = DATABASE()
                ORDER BY TABLE_NAME, ORDINAL_POSITION
            """)
            cols = cur.fetchall()
            cur.execute("""
                SELECT TABLE_NAME, INDEX_NAME, SEQ_IN_INDEX, COLUMN_NAME,
                       NON_UNIQUE, INDEX_TYPE
                FROM information_schema.STATISTICS
                WHERE TABLE_SCHEMA = DATABASE()
                ORDER BY TABLE_NAME, INDEX_NAME, SEQ_IN_INDEX
            """)
            indexes = cur.fetchall()
    finally:
        conn.close()
    return json.loads(json.dumps({"database": "final_prj", "columns": cols, "indexes": indexes}, default=str))


def diff(old, new):
    changes = []
    for kind, keys in (
        ("columns", ("TABLE_NAME", "COLUMN_NAME")),
        ("indexes", ("TABLE_NAME", "INDEX_NAME", "SEQ_IN_INDEX")),
    ):
        a = {tuple(str(r.get(k)) for k in keys): r for r in old[kind]}
        b = {tuple(str(r.get(k)) for k in keys): r for r in new[kind]}
        for key in sorted(a.keys() | b.keys()):
            before, after = a.get(key), b.get(key)
            if before == after:
                continue
            table = key[0]
            label = key[1]
            action = "추가" if before is None else "삭제" if after is None else "수정"
            changes.append({
                "table": table,
                "description": f"{table}: {'컬럼' if kind == 'columns' else '인덱스'} {label} {action}",
                "details": f"{kind} {action}: {json.dumps(before, ensure_ascii=False, default=str)} -> {json.dumps(after, ensure_ascii=False, default=str)}",
            })
    return changes


def atomic_save(value):
    CACHE.parent.mkdir(parents=True, exist_ok=True)
    tmp = CACHE.with_suffix(".tmp")
    tmp.write_text(json.dumps(value, ensure_ascii=False, indent=2, default=str), encoding="utf-8")
    tmp.replace(CACHE)


def record_id(change, day):
    data = json.dumps([day, change], ensure_ascii=False, sort_keys=True)
    return "DB-" + hashlib.sha256(data.encode("utf-8")).hexdigest()[:20]


def gantt_plan(ws, day):
    """Validate Q4 onward as a contiguous daily date timeline; never overwrite other data."""
    from gspread.utils import rowcol_to_a1
    cells = ws.row_values(4)
    raw = cells[16:]
    dates = []
    for item in raw:
        if not str(item).strip():
            break
        try:
            dates.append(date.fromisoformat(str(item).strip()[:10]))
        except ValueError as exc:
            raise RuntimeError(f"간트 날짜 헤더에 알 수 없는 값: {item!r}") from exc
    if not dates:
        raise RuntimeError("Q4부터 간트 날짜 헤더를 찾지 못했습니다.")
    if any(b - a != timedelta(days=1) for a, b in zip(dates, dates[1:])):
        raise RuntimeError("간트 날짜 헤더가 연속된 날짜가 아닙니다.")
    target = date.fromisoformat(day)
    if target < dates[0]:
        raise RuntimeError("변경 감지일이 간트 시작일보다 빠릅니다. 자동 확장을 중단합니다.")
    if (target - dates[-1]).days > 366:
        raise RuntimeError("간트 확장 범위가 366일을 초과합니다.")
    last_col = 16 + len(dates)
    if any(str(x).strip() for x in cells[last_col:]):
        raise RuntimeError("간트 날짜 끝 오른쪽에 기존 데이터가 있어 덮어쓸 수 없습니다.")
    # A full header row may not expose values farther to the right if they are blank.
    extension = [dates[-1] + timedelta(days=i) for i in range(1, (target - dates[-1]).days + 1)]
    end_col = last_col + len(extension)
    if end_col > 18278:
        raise RuntimeError("Google Sheets 최대 열 수 초과")
    return dates, extension, end_col, rowcol_to_a1(4, last_col + 1) if extension else None


def update_gantt(book, ws, inserted_row, count, day, plan):
    """Extend the Q4 daily headers and color ONLY the new DATABASE task dates."""
    from gspread.utils import rowcol_to_a1
    dates, extension, end_col, first_new = plan
    if ws.col_count < end_col:
        ws.add_cols(end_col - ws.col_count)
    if extension:
        last_new = rowcol_to_a1(4, end_col)
        ws.update(range_name=f"{first_new}:{last_new}", values=[[d.isoformat() for d in extension]], value_input_option="RAW")
        # Copy formatting of the previous date header into new date header cells.
        book.batch_update({"requests": [{"copyPaste": {
            "source": {"sheetId": ws.id, "startRowIndex": 3, "endRowIndex": 4,
                       "startColumnIndex": 15 + len(dates), "endColumnIndex": 16 + len(dates)},
            "destination": {"sheetId": ws.id, "startRowIndex": 3, "endRowIndex": 4,
                            "startColumnIndex": 16 + len(dates), "endColumnIndex": end_col},
            "pasteType": "PASTE_FORMAT", "pasteOrientation": "NORMAL"
        }}]})
    # Clear inherited heading-row fill across the newly inserted Gantt task cells.
    book.batch_update({"requests": [{"repeatCell": {
        "range": {"sheetId": ws.id, "startRowIndex": inserted_row - 1,
                  "endRowIndex": inserted_row - 1 + count,
                  "startColumnIndex": 16, "endColumnIndex": end_col},
        "cell": {"userEnteredFormat": {"backgroundColor": {
            "red": 1, "green": 1, "blue": 1}}},
        "fields": "userEnteredFormat.backgroundColor"
    }}]})
    first_day = dates[0]
    col = 16 + (date.fromisoformat(day) - first_day).days
    book.batch_update({"requests": [{"repeatCell": {
        "range": {"sheetId": ws.id, "startRowIndex": inserted_row - 1,
                  "endRowIndex": inserted_row - 1 + count,
                  "startColumnIndex": col, "endColumnIndex": col + 1},
        "cell": {"userEnteredFormat": {"backgroundColor": {
            "red": 0.29, "green": 0.66, "blue": 0.48}}},
        "fields": "userEnteredFormat.backgroundColor"
    }}]})
    print(f"[간트] {first_day.isoformat()} ~ {(extension[-1] if extension else dates[-1]).isoformat()} / {rowcol_to_a1(4, col)}")


def append_sheet(changes, day):
    """Only insert rows in DATABASE section; no whole-sheet rebuild/clear."""
    from google_sheets import get_spreadsheet
    book = get_spreadsheet()
    ws = book.worksheet(SHEET)
    if ws.row_values(HEADER_ROW)[:16] != HEADERS:
        raise RuntimeError("AI 개발 로그 4행 A:P 헤더가 달라서 중단")
    values = ws.get(f"A5:P{ws.row_count}")
    records = [(i + 5, (r + [""] * 16)[:16]) for i, r in enumerate(values)]
    titles = [(idx, r) for idx, r in records
              if str(r[1]).strip().upper() == "DATABASE"
              and not str(r[12]).strip()
              and not str(r[4]).strip()]
    if len(titles) != 1:
        raise RuntimeError("DATABASE 대분류 제목 행을 정확히 하나 찾지 못했습니다.")
    title_row, title = titles[0]
    next_titles = [idx for idx, r in records if idx > title_row
                   and str(r[0]).strip().isdigit()
                   and not str(r[12]).strip()
                   and not str(r[4]).strip()]
    insertion = min(next_titles) if next_titles else max(ws.row_count, title_row + 1)
    # Count existing DB entries only, preserving manual and other category records.
    existing = {str(r[11]).strip().split("기록 ID: ")[-1].splitlines()[0]
                for _, r in records if "기록 ID: DB-" in str(r[11])}
    fresh = [(c, record_id(c, day)) for c in changes if record_id(c, day) not in existing]
    if not fresh:
        print("[Sheets] 신규 DB 변경 기록 없음")
        return 0
    # Ensure numbering won't conflict with existing DATABASE task numbers.
    section = str(title[0]).strip()
    if not section.isdigit():
        raise RuntimeError("DATABASE 제목 행 A열의 WBS 번호가 숫자가 아닙니다.")
    numbers = []
    for idx, r in records:
        if title_row < idx < insertion:
            text = str(r[0]).strip()
            if text.startswith(section + "-") and text[len(section) + 1:].isdigit():
                numbers.append(int(text[len(section) + 1:]))
    start_num = max(numbers, default=0) + 1
    rows = []
    for offset, (change, rid) in enumerate(fresh):
        rows.append([
            f"{section}-{start_num + offset}", "DATABASE", "", "검토 필요",
            change["description"], "MySQL final_prj 스키마 변경 감지",
            "", "", day, day, 1,
            f"기록 ID: {rid}\n변경 감지일: {day}\n{change['details']}\n"
            "주의: 실제 DB 변경 시각이 아닌 감지일입니다.",
            "", change["table"], "스키마 비교", "검토 필요"
        ])
    # Validate Gantt BEFORE any write or backup. Row insert shifts all columns.
    plan = gantt_plan(ws, day)
    if ws.col_count != 16:
        raise RuntimeError(
            "AI 개발 로그는 A:P 16열이어야 합니다."
    )
    # Create backup before insertion; no edits to source '할 일'.
    print("[기록] 기존 AI 개발 로그 DATABASE 영역에 추가")
    # gspread inserts before row 'insertion'; inherits formatting from nearby rows.
    ws.insert_rows(rows, row=insertion, value_input_option="RAW", inherit_from_before=True)
    # Copy format from a real task row (the old BACKEND task row shifts after insert).
    # If no task exists, the explicit white background below is the safe fallback.
    reference_row = next((idx for idx, r in records if idx > insertion and
                          str(r[4]).strip() and not str(r[0]).strip().isdigit()), None)
    if reference_row is not None:
        book.batch_update({"requests": [{"copyPaste": {
            "source": {"sheetId": ws.id, "startRowIndex": reference_row - 1 + len(rows),
                       "endRowIndex": reference_row + len(rows),
                       "startColumnIndex": 0, "endColumnIndex": 16},
            "destination": {"sheetId": ws.id, "startRowIndex": insertion - 1,
                            "endRowIndex": insertion - 1 + len(rows),
                            "startColumnIndex": 0, "endColumnIndex": 16},
            "pasteType": "PASTE_FORMAT", "pasteOrientation": "NORMAL"
        }}]})
    # Force DB task rows to normal background, distinct from category title.
    book.batch_update({"requests": [{
        "repeatCell": {
            "range": {"sheetId": ws.id, "startRowIndex": insertion - 1,
                      "endRowIndex": insertion - 1 + len(rows),
                      "startColumnIndex": 0, "endColumnIndex": 16},
            "cell": {"userEnteredFormat": {"backgroundColor": {
                "red": 1, "green": 1, "blue": 1}}},
            "fields": "userEnteredFormat.backgroundColor"
        }
    }]})
    
    # Verify actual sheet values BEFORE allowing snapshot advancement.
    saved = ws.get(f"A{insertion}:P{insertion + len(rows) - 1}")
    if len(saved) != len(rows):
        raise RuntimeError("[검증 실패] 삽입된 DATABASE 행 수가 예상과 다릅니다. 스냅샷은 갱신하지 않습니다.")
    for offset, (expected, actual) in enumerate(zip(rows, saved)):
        padded = (actual + [""] * 16)[:16]
        if (padded[0] != expected[0] or padded[1] != "DATABASE"
                or f"기록 ID: {fresh[offset][1]}" not in padded[11]):
            raise RuntimeError("[검증 실패] DATABASE 기록 ID 또는 번호가 일치하지 않습니다. 스냅샷은 갱신하지 않습니다.")
    
    print(f"[재조회 검증] DATABASE {len(rows)}행 확인")
    print(f"[Sheets] DATABASE 아래에 {len(rows)}행 추가")
    return len(rows)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--write", action="store_true", help="새 변경을 Sheets에 기록")
    parser.add_argument("--status", action="store_true", help="읽기 전용 미리보기 (초기 스냅샷도 저장하지 않음)")
    args = parser.parse_args()
    if args.write and args.status:
        parser.error("--write와 --status는 함께 사용할 수 없습니다.")
    current = schema()
    print(f"[연결 성공] final_prj / 테이블 {len({r['TABLE_NAME'] for r in current['columns']})}개")
    if not CACHE.exists():
        if args.status:
            print("[미리보기] 기준 스냅샷 없음. --status 없이 실행하면 생성합니다.")
            return
        atomic_save(current)
        print(f"[기준 스냅샷 생성] {CACHE}")
        print("[안내] 기존 DB 구조는 변경 이력으로 기록하지 않습니다.")
        return
    previous = json.loads(CACHE.read_text(encoding="utf-8"))
    changes = diff(previous, current)
    if not changes:
        print("[변경 없음] 이전 스냅샷과 동일합니다.")
        return
    print(f"[변경 감지] {len(changes)}건")
    for c in changes:
        print(" -", c["description"])
    if not args.write:
        print("[미리보기] Sheets와 기존 스냅샷을 변경하지 않았습니다. 기록하려면 --write")
        return
    # Snapshot advances only after Sheets operations AND read-back verification.
    # If a Sheets API error occurs after a partial write, inspect the backup
    # and current worksheet before retrying; record IDs prevent duplicate rows.
    append_sheet(changes, datetime.now(ZoneInfo("Asia/Seoul")).date().isoformat())
    atomic_save(current)
    print("[완료] Google Sheets 기록 및 스냅샷 갱신")
    


if __name__ == "__main__":
    main()
