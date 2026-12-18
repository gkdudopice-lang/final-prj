
from unittest.mock import Mock, patch

from google_sheets import record_wbs_development


# ==========================================
# 가상 커밋 데이터
# ==========================================

commit = {
    "hash": "abc123456789",
    "date": "2026-12-17",
    "author": "심규민",
    "message": "ChatRoom 엔티티 수정"
}

report = {
    "main_task": "ChatRoom 방장 권한 필드 추가"
}


# ==========================================
# 가상 Google Sheets 생성
# ==========================================

def create_mock_worksheet(
    existing=None,
    empty_task=False
):
    worksheet = Mock()

    worksheet.col_values.return_value = [
        "",
        "",
        "",
        "WBS 순번",
        "4-1-1",
        "4-1-2"
    ]

    def mock_get(cell_range):
        if cell_range == "E5:F5":
            if empty_task:
                return [["", ""]]

            return [["ChatRoom", "엔티티 생성"]]

        if cell_range == "GN5:GS5":
            return [existing] if existing else []

        return []

    worksheet.get.side_effect = mock_get

    return worksheet


# ==========================================
# 테스트 1. 신규 개발 기록
# ==========================================

def test_new_record():
    worksheet = create_mock_worksheet()

    result = record_wbs_development(
        "4-1-1",
        commit,
        report,
        worksheet=worksheet,
        dry_run=False
    )

    assert result is True

    worksheet.update.assert_called_once()

    args = worksheet.update.call_args.kwargs
    values = args["values"][0]

    assert args["range_name"] == "GN5:GS5"
    assert "[SHA:abc123456789]" in values[0]
    assert values[1] == "2026-12-17"
    assert values[2] == "심규민"
    assert values[3] == 1
    assert values[4] == "검토 필요"
    assert values[5] == "미확인"

    print("[통과] 신규 개발 기록")


# ==========================================
# 테스트 2. 기존 개발 기록 누적
# ==========================================

def test_append_record():
    old_record = (
        "[2026-12-16] 기존 작업자\n"
        "ChatRoom 엔티티 생성\n"
        "[SHA:old123]"
    )

    worksheet = create_mock_worksheet(
        existing=[
            old_record,
            "2026-12-16",
            "기존 작업자",
            "1",
            "검토 필요",
            "미확인"
        ]
    )

    result = record_wbs_development(
        "4-1-1",
        commit,
        report,
        worksheet=worksheet,
        dry_run=False
    )

    assert result is True

    values = (
        worksheet.update.call_args
        .kwargs["values"][0]
    )

    assert old_record in values[0]
    assert "[SHA:abc123456789]" in values[0]
    assert values[1] == "2026-12-17"
    assert values[2] == "기존 작업자, 심규민"
    assert values[3] == 2

    print("[통과] 기존 개발 기록 누적")


# ==========================================
# 테스트 3. 동일 커밋 중복 방지
# ==========================================

def test_duplicate_commit():
    worksheet = create_mock_worksheet(
        existing=[
            "[SHA:abc123456789]",
            "2026-12-17",
            "심규민",
            "1",
            "검토 필요",
            "미확인"
        ]
    )

    result = record_wbs_development(
        "4-1-1",
        commit,
        report,
        worksheet=worksheet,
        dry_run=False
    )

    assert result is False

    worksheet.update.assert_not_called()

    print("[통과] 동일 커밋 중복 방지")


# ==========================================
# 테스트 4. 빈 WBS 항목 보호
# ==========================================

def test_empty_wbs():
    worksheet = create_mock_worksheet(
        empty_task=True
    )

    result = record_wbs_development(
        "4-1-1",
        commit,
        report,
        worksheet=worksheet,
        dry_run=False
    )

    assert result is False

    worksheet.update.assert_not_called()

    print("[통과] 빈 WBS 항목 보호")


# ==========================================
# 테스트 5. 미리보기 모드
# ==========================================

def test_dry_run():
    worksheet = create_mock_worksheet()

    result = record_wbs_development(
        "4-1-1",
        commit,
        report,
        worksheet=worksheet
    )

    assert result is True

    worksheet.update.assert_not_called()

    print("[통과] 미리보기 모드")


# ==========================================
# 테스트 실행
# ==========================================

if __name__ == "__main__":
    print("\n========== WBS 개발 기록 테스트 ==========\n")

    # 실제 Google Sheets 연결을 강제로 차단
    with patch(
        "google_sheets.get_spreadsheet",
        side_effect=AssertionError(
            "테스트 중 실제 Google Sheets 연결 금지"
        )
    ):
        test_new_record()
        test_append_record()
        test_duplicate_commit()
        test_empty_wbs()
        test_dry_run()

    print("\n========== 모든 테스트 완료 ==========")
