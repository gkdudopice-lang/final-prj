
from pathlib import Path
import gspread
from gspread.utils import rowcol_to_a1

from datetime import datetime
import json



# ==========================================
# 기본 설정
# ==========================================

BASE_DIR = Path(__file__).resolve().parent

CREDENTIALS_PATH = (
    BASE_DIR / "credentials" / "google-service-account.json"
)

SPREADSHEET_ID = "1UJXPBX3ZmuqVMZMAWdHthhjy8eN2n7Zbjsx208yv72M"

WORKSHEET_NAME = "실행 이력"
TODO_WORKSHEET_NAME = "할 일"
AUTO_WORKSHEET_NAME = "자동 개발 기록"
COMMIT_HISTORY_WORKSHEET_NAME = "커밋 처리 이력"
# 할 일 시트의 헤더 및 데이터 시작 행
HEADER_ROW = 4
DATA_START_ROW = 5


# ==========================================
# Google Sheets 연결
# ==========================================

def get_spreadsheet():
    if not CREDENTIALS_PATH.exists():
        raise FileNotFoundError(
            f"인증 파일을 찾을 수 없습니다: {CREDENTIALS_PATH}"
        )

    gc = gspread.service_account(
        filename=str(CREDENTIALS_PATH)
    )

    return gc.open_by_key(SPREADSHEET_ID)


def connect_google_sheets():
    spreadsheet = get_spreadsheet()

    print(f"스프레드시트 연결 성공: {spreadsheet.title}")

    try:
        worksheet = spreadsheet.worksheet(WORKSHEET_NAME)
        print(f"기존 시트 확인: {WORKSHEET_NAME}")

    except gspread.WorksheetNotFound:
        worksheet = spreadsheet.add_worksheet(
            title=WORKSHEET_NAME,
            rows=1000,
            cols=10
        )

        worksheet.append_row([
            "실행 일시",
            "프로젝트",
            "실행 구분",
            "실행 명령",
            "결과",
            "소요 시간(초)",
            "성공 테스트 수",
            "실패 테스트 수",
            "오류 내용"
        ])

        print(f"새 시트 생성 성공: {WORKSHEET_NAME}")

    return worksheet


# ==========================================
# 할 일 시트 구조 읽기
# ==========================================





def get_todo_template():
    """
    기존 할 일 시트의 WBS 전체 데이터를 읽는다.
    원본 시트는 수정하지 않는다.
    """
    spreadsheet = get_spreadsheet()
    worksheet = spreadsheet.worksheet(TODO_WORKSHEET_NAME)

    # A~L열의 데이터만 조회 (간트차트 날짜 열 제외)
    records = worksheet.get(
        f"A{DATA_START_ROW}:L{worksheet.row_count}"
    )

    # A~L열에 대응하는 명칭
    column_names = [
        "WBS 순번",
        "구분",
        "중요도",
        "현황",
        "설명",
        "목표 명",
        "link",
        "담당자",
        "시작일",
        "종료일",
        "소요일수",
        "컬럼_L",
    ]

    wbs_list = []

    for row_number, row in enumerate(
        records, start=DATA_START_ROW
    ):
        # 12개 열에 맞춰 빈 값 보정
        row = row + [""] * (len(column_names) - len(row))
        row = row[:len(column_names)]

        item = {
            name: value.strip()
            for name, value in zip(column_names, row)
        }

        # WBS 번호가 없는 행은 제외
        if not item["WBS 순번"]:
            continue

        item["_row_number"] = row_number
        wbs_list.append(item)

    print(f"\nWBS 전체 조회 완료: {len(wbs_list)}개")

    return wbs_list




# ==========================================
# 할 일 시트 복사
# ==========================================

def connect_auto_record_worksheet():
    """
    자동 개발 기록 시트를 가져온다.

    기존 시트가 있으면 그대로 사용한다.
    없으면 할 일 시트를 복사한다.

    원본 WBS 데이터, 수식, 간트차트,
    서식을 모두 유지한다.
    """

    spreadsheet = get_spreadsheet()

    # 기존 자동 개발 기록 시트 확인
    try:
        worksheet = spreadsheet.worksheet(
            AUTO_WORKSHEET_NAME
        )

        print(
            f"기존 자동 개발 기록 시트 사용: "
            f"{AUTO_WORKSHEET_NAME}"
        )

        return worksheet

    except gspread.WorksheetNotFound:
        pass

    # 원본 할 일 시트 가져오기
    todo_worksheet = spreadsheet.worksheet(
        TODO_WORKSHEET_NAME
    )

    # 원본 WBS 시트 전체 복사
    worksheet = spreadsheet.duplicate_sheet(
        todo_worksheet.id,
        new_sheet_name=AUTO_WORKSHEET_NAME
    )

    print("자동 개발 기록 시트 생성 완료")
    print("기존 WBS 데이터 유지")
    print("기존 수식 유지")
    print("기존 간트차트 유지")
    print("기존 서식 유지")

    return worksheet


# ==========================================
# 담당자 목록 가져오기
# ==========================================

def get_assignees():
    spreadsheet = get_spreadsheet()

    worksheet = spreadsheet.worksheet(
        TODO_WORKSHEET_NAME
    )

    headers = worksheet.row_values(HEADER_ROW)

    if "담당자" not in headers:
        raise ValueError(
            f"'담당자' 열을 찾을 수 없습니다. "
            f"실제 헤더: {headers}"
        )

    assignee_col = headers.index("담당자") + 1

    values = worksheet.col_values(assignee_col)[
        DATA_START_ROW - 1:
    ]

    assignees = list(dict.fromkeys(
        value.strip()
        for value in values
        if value.strip() and value.strip() != "공통"
    ))

    print("스프레드시트 담당자 목록")

    for name in assignees:
        print(f"- {name}")

    return assignees

# ==========================================
# 커밋 처리 이력 관리
# ==========================================

COMMIT_HISTORY_HEADERS = [
    "커밋 SHA",
    "짧은 SHA",
    "커밋 일시",
    "작성자",
    "커밋 메시지",
    "처리 상태",
    "WBS 매칭 상태",
    "AI 분석 결과",
    "WBS 매칭 결과",
    "처리 일시",
    "오류 내용"
]


def get_commit_history_worksheet(create=False):
    """
    커밋 처리 이력 시트를 가져온다.

    create=False:
        조회만 수행한다.
        시트가 없으면 None 반환.

    create=True:
        시트가 없으면 새로 생성한다.
    """
    spreadsheet = get_spreadsheet()

    try:
        return spreadsheet.worksheet(
            COMMIT_HISTORY_WORKSHEET_NAME
        )

    except gspread.WorksheetNotFound:
        if not create:
            return None

    worksheet = spreadsheet.add_worksheet(
        title=COMMIT_HISTORY_WORKSHEET_NAME,
        rows=2000,
        cols=len(COMMIT_HISTORY_HEADERS)
    )

    worksheet.append_row(
        COMMIT_HISTORY_HEADERS,
        value_input_option="RAW"
    )

    print(
        f"커밋 처리 이력 시트 생성: "
        f"{COMMIT_HISTORY_WORKSHEET_NAME}"
    )

    return worksheet

def get_processed_commit_hashes():
    """
    SUCCESS 상태인 커밋 SHA 목록을 조회한다.
    FAILED 상태는 재처리할 수 있도록 제외한다.
    """
    worksheet = get_commit_history_worksheet(
        create=False
    )

    if worksheet is None:
        return set()

    records = worksheet.get_all_records()

    processed_hashes = {
        str(row.get("커밋 SHA", "")).strip()
        for row in records
        if (
            str(row.get("커밋 SHA", "")).strip()
            and row.get("처리 상태") == "SUCCESS"
        )
    }

    return processed_hashes





def record_commit_result(
    commit,
    report,
    match_result,
    status="SUCCESS",
    error=""
):
    """
    커밋 처리 결과를 기록한다.

    SUCCESS 커밋은 중복 기록하지 않는다.
    FAILED 커밋은 기존 행을 갱신하여 재처리한다.
    """

    if status not in ("SUCCESS", "FAILED"):
        raise ValueError(
            "처리 상태는 SUCCESS 또는 FAILED만 가능합니다."
        )

    worksheet = get_commit_history_worksheet(
        create=True
    )

    report = report or {}
    match_result = match_result or {}

    commit_hash = (
        commit.get("hash")
        or commit.get("commit_hash")
        or report.get("commit_hash", "")
    )

    if not commit_hash:
        raise ValueError(
            "커밋 SHA가 없어 기록할 수 없습니다."
        )

    # 기존 이력 조회
    records = worksheet.get_all_records()

    existing_row = None

    for index, record in enumerate(records, start=2):
        if str(record.get("커밋 SHA", "")).strip() == commit_hash:
            existing_row = index

            if record.get("처리 상태") == "SUCCESS":
                print(
                    f"[중복 제외] 이미 처리된 커밋: "
                    f"{commit_hash[:7]}"
                )
                return False

            break

    # WBS 매칭 결과의 실제 상태 필드 사용
    match_status = (
        match_result.get("status")
        or match_result.get("match_status", "")
    )

    row = [
        commit_hash,
        commit.get("short_hash", report.get("short_hash", "")),
        commit.get("date", report.get("commit_date", "")),
        commit.get("author", report.get("author", "")),
        commit.get("message", report.get("commit_message", "")),
        status,
        match_status,
        json.dumps(report, ensure_ascii=False),
        json.dumps(match_result, ensure_ascii=False),
        datetime.now().astimezone().isoformat(
            timespec="seconds"
        ),
        error
    ]

    if existing_row:
        # 실패 기록이 있으면 기존 행 갱신
        worksheet.update(
            f"A{existing_row}:K{existing_row}",
            [row],
            value_input_option="RAW"
        )

        print(
            f"[커밋 이력 갱신] "
            f"{commit_hash[:7]} / {status}"
        )

    else:
        # 신규 커밋 기록
        worksheet.append_row(
            row,
            value_input_option="RAW"
        )

        print(
            f"[커밋 이력 기록 완료] "
            f"{commit_hash[:7]} / {status}"
        )

    return True





# ==========================================
# AI 개발 기록 영역 생성
# ==========================================

def initialize_development_columns():
    spreadsheet = get_spreadsheet()

    worksheet = spreadsheet.worksheet(
        AUTO_WORKSHEET_NAME
    )

    headers = [
        "AI 개발 기록",
        "최근 작업일",
        "실제 작업자",
        "커밋 수",
        "매칭 상태",
        "테스트 결과"
    ]

    start_col = 196  # GN
    end_col = 201    # GS

    # 기존 헤더 확인
    existing_headers = worksheet.row_values(HEADER_ROW)

    existing_headers = existing_headers[195:201]

    if existing_headers == headers:
        print("AI 개발 기록 영역이 이미 존재합니다.")
        return

    # 다른 데이터가 있으면 덮어쓰기 방지
    if worksheet.col_count >= start_col:
        last_col = rowcol_to_a1(
            1, min(worksheet.col_count, end_col)
        ).rstrip("1")

        existing_data = worksheet.get(
            f"GN1:{last_col}{worksheet.row_count}",
            value_render_option="FORMULA"
        )

        if any(
            value != ""
            for row in existing_data
            for value in row
        ):
            raise ValueError(
                "GN~GS 영역에 기존 데이터가 있습니다."
            )

    # 필요한 열만 확장
    if worksheet.col_count < end_col:
        worksheet.add_cols(
            end_col - worksheet.col_count
        )

    # AI 개발 기록 헤더 추가
    worksheet.update(
        range_name="GN4:GS4",
        values=[headers],
        value_input_option="RAW"
    )

    # 헤더 디자인
    worksheet.format("GN4:GS4", {
        "backgroundColor": {
            "red": 0.18,
            "green": 0.35,
            "blue": 0.25
        },
        "textFormat": {
            "bold": True,
            "foregroundColor": {
                "red": 1,
                "green": 1,
                "blue": 1
            }
        },
        "horizontalAlignment": "CENTER",
        "verticalAlignment": "MIDDLE",
        "wrapStrategy": "WRAP"
    })

    print("AI 개발 기록 영역 생성 완료")
    print("추가 범위: GN4:GS4")
    print("기존 WBS 및 간트차트 유지")

# ==========================================
# WBS별 AI 개발 기록 누적
# ==========================================

def record_wbs_development(
    wbs_number,
    commit,
    report,
    match_status="검토 필요",
    test_result="미확인",
    worksheet=None,
    dry_run=True
):
    """
    해당 WBS 행에 AI 개발 기록을 누적한다.

    dry_run=True:
        실제 시트에 기록하지 않고 결과만 확인한다.
    """

    # 시트 연결
    if worksheet is None:
        spreadsheet = get_spreadsheet()

        worksheet = spreadsheet.worksheet(
            AUTO_WORKSHEET_NAME
        )

    wbs_number = str(wbs_number).strip()

    if not wbs_number:
        raise ValueError("WBS 번호가 없습니다.")

    # ======================================
    # 1. WBS 번호로 행 검색
    # ======================================

    wbs_values = worksheet.col_values(1)

    matched_rows = [
        index
        for index, value in enumerate(
            wbs_values, start=1
        )
        if (
            index >= DATA_START_ROW
            and str(value).strip() == wbs_number
        )
    ]

    if not matched_rows:
        print(f"[WBS 없음] {wbs_number}")
        return False

    if len(matched_rows) > 1:
        raise ValueError(
            f"WBS 번호가 중복되었습니다: {wbs_number}"
        )

    row_number = matched_rows[0]

    # 업무 내용이 없는 빈 WBS 보호
    task_values = worksheet.get(
        f"E{row_number}:F{row_number}"
    )

    if not any(
        str(value).strip()
        for row in task_values
        for value in row
    ):
        print(f"[빈 WBS 제외] {wbs_number}")
        return False

    # ======================================
    # 2. 커밋 정보 가져오기
    # ======================================

    commit_hash = str(
        commit.get("hash")
        or commit.get("commit_hash")
        or report.get("commit_hash")
        or ""
    ).strip()

    if not commit_hash:
        raise ValueError("커밋 SHA가 없습니다.")

    commit_date = str(
        commit.get("date")
        or report.get("commit_date")
        or ""
    )[:10]

    if not commit_date:
        raise ValueError("커밋 날짜가 없습니다.")

    author = (
        commit.get("author")
        or report.get("author")
        or "미확인"
    )

    main_task = (
        report.get("main_task")
        or commit.get("message")
        or "작업 내용 미확인"
    )

    # ======================================
    # 3. 기존 개발 기록 조회
    # ======================================

    existing_rows = worksheet.get(
        f"GN{row_number}:GS{row_number}"
    )

    existing = (
        existing_rows[0]
        if existing_rows
        else []
    )

    existing = (
        existing + [""] * 6
    )[:6]

    old_record = str(existing[0])
    old_date = str(existing[1])
    old_authors = str(existing[2])
    old_count = str(existing[3])

    # ======================================
    # 4. 동일 커밋 중복 방지
    # ======================================

    commit_marker = f"[SHA:{commit_hash}]"

    if commit_marker in old_record:
        print(
            f"[중복 제외] "
            f"{wbs_number} / {commit_hash[:7]}"
        )
        return False

    # ======================================
    # 5. 새로운 개발 기록 생성
    # ======================================

    new_record = (
        f"[{commit_date}] {author}\n"
        f"{main_task}\n"
        f"{commit_marker}"
    )

    if old_record.strip():
        combined_record = (
            old_record.rstrip()
            + "\n\n"
            + new_record
        )
    else:
        combined_record = new_record

    # ======================================
    # 6. 실제 작업자 누적
    # ======================================

    authors = [
        name.strip()
        for name in old_authors.split(",")
        if name.strip()
    ]

    if author not in authors:
        authors.append(author)

    combined_authors = ", ".join(authors)

    # ======================================
    # 7. 커밋 수 및 최근 작업일
    # ======================================

    commit_count = int(old_count or 0) + 1

    latest_date = max(
        old_date,
        commit_date
    )

    values = [[
        combined_record,
        latest_date,
        combined_authors,
        commit_count,
        match_status,
        test_result
    ]]

    target_range = (
        f"GN{row_number}:GS{row_number}"
    )

    # ======================================
    # 8. 실제 기록 전 확인
    # ======================================

    if dry_run:
        print("\n========== 기록 미리보기 ==========")
        print(f"WBS 번호: {wbs_number}")
        print(f"대상 행: {row_number}")
        print(f"기록 범위: {target_range}")
        print(f"최근 작업일: {latest_date}")
        print(f"실제 작업자: {combined_authors}")
        print(f"커밋 수: {commit_count}")
        print(f"매칭 상태: {match_status}")
        print(f"테스트 결과: {test_result}")
        print(f"\n개발 기록:\n{combined_record}")
        print("\n실제 시트 변경 없음")

        return True

    # Google Sheets 셀 글자 수 제한 보호
    if len(combined_record) > 50000:
        raise ValueError(
            "개발 기록이 셀 글자 수 제한을 초과했습니다."
        )

    # ======================================
    # 9. 실제 Google Sheets 기록
    # ======================================

    worksheet.update(
        range_name=target_range,
        values=values,
        value_input_option="RAW"
    )

    print(
        f"[WBS 개발 기록 완료] "
        f"{wbs_number} / {commit_hash[:7]}"
    )

    return True




# ==========================================
# 자동 개발 기록 시트 구조 확인
# ==========================================

def inspect_auto_record_layout():
    """
    자동 개발 기록 시트의 구조를 확인한다.
    시트 생성, 삭제, 수정은 수행하지 않는다.
    """
    spreadsheet = get_spreadsheet()

    try:
        worksheet = spreadsheet.worksheet(
            AUTO_WORKSHEET_NAME
        )

    except gspread.WorksheetNotFound:
        print("자동 개발 기록 시트가 존재하지 않습니다.")
        return

    print("\n========== 자동 개발 기록 시트 구조 ==========")

    print(f"시트 이름: {worksheet.title}")
    print(f"전체 행 수: {worksheet.row_count}")
    print(f"전체 열 수: {worksheet.col_count}")

    last_column = rowcol_to_a1(
        1,
        worksheet.col_count
    ).rstrip("1")

    print(f"할당된 마지막 열: {last_column}")

    # 1~4행 헤더 확인
    for row_number in range(1, HEADER_ROW + 1):
        print(f"\n[{row_number}행 헤더]")

        headers = worksheet.row_values(row_number)

        for index, value in enumerate(headers, start=1):
            if value:
                cell = rowcol_to_a1(row_number, index)
                print(f"{cell}: {value}")

    # 5행 데이터 확인
    print("\n[5행 데이터]")

    row = worksheet.row_values(DATA_START_ROW)

    for index, value in enumerate(row, start=1):
        if value:
            cell = rowcol_to_a1(DATA_START_ROW, index)
            print(f"{cell}: {value}")

    if not any(row):
        print("5행에 데이터가 없습니다.")

    print("\n========== 확인 완료 ==========")


# ==========================================
# 실행 테스트
# ==========================================

if __name__ == "__main__":

    wbs_list = get_todo_template()

    inspect_auto_record_layout()

    # 실제 설명 또는 목표가 있는 항목
    task_items = [
        item for item in wbs_list
        if item.get("설명") or item.get("목표 명")
    ]

    # 상위 분류 항목
    group_items = [
        item for item in wbs_list
        if (
            item.get("구분")
            and not item.get("설명")
            and not item.get("목표 명")
        )
    ]

    # 업무 정보가 없는 빈 항목
    empty_items = [
        item for item in wbs_list
        if not any([
            item.get("구분"),
            item.get("설명"),
            item.get("목표 명"),
        ])
    ]

    print("\n========== WBS 데이터 분류 결과 ==========")
    print(f"전체 WBS: {len(wbs_list)}개")
    print(f"업무 내용 있음: {len(task_items)}개")
    print(f"상위 분류: {len(group_items)}개")
    print(f"빈 항목: {len(empty_items)}개")

    print("\n========== 업무 내용이 있는 WBS ==========")

    for item in task_items:
        print(
            f"{item['WBS 순번']} | "
            f"{item['구분']} | "
            f"{item['설명']} | "
            f"담당자: {item['담당자']}"
        )

    print("\n========== 빈 항목 ==========")

    for item in empty_items:
        print(
            f"WBS: {item['WBS 순번']} | "
            f"행: {item['_row_number']}"
        )
