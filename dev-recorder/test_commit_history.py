
from unittest.mock import patch

from google_sheets import (
    get_processed_commit_hashes,
    record_commit_result,
)


# ==========================================
# 가짜 Google Sheets
# ==========================================

class FakeWorksheet:

    def __init__(self, records=None):
        self.records = records or []
        self.appended_rows = []
        self.updated_rows = []

    def get_all_records(self):
        return self.records

    def append_row(self, row, value_input_option=None):
        self.appended_rows.append(row)

    def update(
        self,
        range_name,
        values,
        value_input_option=None
    ):
        self.updated_rows.append({
            "range": range_name,
            "values": values
        })

        row_number = int(
            range_name.split(":")[0][1:]
        )

        record_index = row_number - 2

        headers = [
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

        self.records[record_index] = dict(
            zip(headers, values[0])
        )


# ==========================================
# 테스트 데이터
# ==========================================

fake_worksheet = FakeWorksheet([
    {
        "커밋 SHA": "success123",
        "처리 상태": "SUCCESS",
    },
    {
        "커밋 SHA": "failed456",
        "처리 상태": "FAILED",
    },
])


# ==========================================
# 테스트 1. SUCCESS 커밋 조회
# ==========================================

def test_processed_commit_hashes():

    with patch(
        "google_sheets.get_commit_history_worksheet",
        return_value=fake_worksheet
    ):
        result = get_processed_commit_hashes()

    assert "success123" in result
    assert "failed456" not in result

    print("[통과] SUCCESS 커밋만 중복 처리 대상으로 확인")


# ==========================================
# 테스트 2. SUCCESS 커밋 중복 방지
# ==========================================

def test_duplicate_commit():

    commit = {
        "hash": "success123",
        "short_hash": "success1",
        "author": "테스트",
        "message": "중복 테스트",
        "date": "2026-12-17",
    }

    with patch(
        "google_sheets.get_commit_history_worksheet",
        return_value=fake_worksheet
    ):
        result = record_commit_result(
            commit=commit,
            report={},
            match_result={},
        )

    assert result is False
    assert len(fake_worksheet.appended_rows) == 0
    assert len(fake_worksheet.updated_rows) == 0

    print("[통과] 이미 성공한 커밋 중복 기록 방지")


# ==========================================
# 테스트 3. FAILED 커밋 재처리
# ==========================================

def test_failed_commit_retry():

    commit = {
        "hash": "failed456",
        "short_hash": "failed4",
        "author": "테스트",
        "message": "실패 커밋 재처리 테스트",
        "date": "2026-12-17",
    }

    with patch(
        "google_sheets.get_commit_history_worksheet",
        return_value=fake_worksheet
    ):
        result = record_commit_result(
            commit=commit,
            report={},
            match_result={},
            status="SUCCESS",
        )

    assert result is True
    assert len(fake_worksheet.updated_rows) == 1
    assert len(fake_worksheet.appended_rows) == 0

    assert (
        fake_worksheet.records[1]["처리 상태"]
        == "SUCCESS"
    )

    print("[통과] FAILED 커밋 기존 행 갱신")


# ==========================================
# 전체 테스트 실행
# ==========================================

if __name__ == "__main__":

    print("\n========== 커밋 중복 방지 테스트 ==========\n")

    test_processed_commit_hashes()
    test_duplicate_commit()
    test_failed_commit_retry()

    print("\n========== 모든 테스트 완료 ==========")
