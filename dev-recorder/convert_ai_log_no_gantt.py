
"""기존 AI 개발 로그 원본의 간트차트 제거. 새 시트 생성 없음."""

import argparse
from google_sheets import get_spreadsheet

SOURCE = "AI 개발 로그"

HEADERS = [
    "WBS 순번", "구분", "중요도", "현황", "설명", "목표 명",
    "link", "담당자", "시작일", "종료일", "소요일수",
    "개발 기록 (AI 요약)", "커밋 SHA", "변경 파일",
    "테스트 결과", "검토 상태"
]


def snapshot(ws):
    return ws.get(
        f"A1:P{ws.row_count}",
        value_render_option="FORMULA"
    )


def main():
    parser = argparse.ArgumentParser(
        description="AI 개발 로그 원본 간트차트 제거"
    )
    parser.add_argument(
        "--apply",
        action="store_true",
        help="원본의 Q열 이후를 실제 삭제"
    )
    args = parser.parse_args()

    book = get_spreadsheet()
    ws = book.worksheet(SOURCE)

    if ws.row_values(4)[:16] != HEADERS:
        raise RuntimeError("A4:P4 헤더 불일치. 작업 중단")

    print(f"[원본] {SOURCE} / {ws.row_count}행 / {ws.col_count}열")

    if ws.col_count == 16:
        print("[완료] 이미 간트차트가 제거된 상태입니다.")
        return

    if ws.col_count < 16:
        raise RuntimeError("열이 16개 미만입니다. 작업 중단")

    before = snapshot(ws)

    print(f"[삭제 대상] Q열 이후 {ws.col_count - 16}개 열")

    if not args.apply:
        print("[미리보기] 변경 없음. 적용하려면 --apply")
        return

    book.batch_update({
        "requests": [{
            "deleteDimension": {
                "range": {
                    "sheetId": ws.id,
                    "dimension": "COLUMNS",
                    "startIndex": 16,
                    "endIndex": ws.col_count
                }
            }
        }]
    })

    updated = book.worksheet(SOURCE)

    if updated.col_count != 16:
        raise RuntimeError("열 개수 검증 실패")

    if snapshot(updated) != before:
        raise RuntimeError("기존 A:P 데이터 검증 실패")

    print("[완료] AI 개발 로그 원본 간트차트 제거")
    print("[통과] 기존 A:P 데이터 및 수식 유지")
    print("[통과] 16열 구조 확인")
    print("[확인] 단위테스트와 할일 탭은 변경하지 않았습니다.")


if __name__ == "__main__":
    main()
