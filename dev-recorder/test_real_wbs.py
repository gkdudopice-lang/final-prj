
from google_sheets import get_todo_template


def main():
    print("=" * 55)
    print("실제 WBS 데이터 읽기 테스트")
    print("=" * 55)

    # Google Sheets의 '할 일' 시트 읽기만 수행
    wbs_list = get_todo_template()

    if not wbs_list:
        print("WBS 데이터를 가져오지 못했습니다.")
        return

    print(f"\n전체 WBS 항목: {len(wbs_list)}개")

    # 실제 업무 내용이 있는 항목만 확인
    work_items = []

    for item in wbs_list:
        description = str(item.get("설명", "")).strip()
        target = str(item.get("목표 명", "")).strip()

        if description or target:
            work_items.append(item)

    print(f"업무 내용이 있는 항목: {len(work_items)}개")

    print("\n========== WBS 샘플 ==========")

    for item in work_items[:10]:
        print("-" * 40)
        print("WBS:", item.get("WBS 순번"))
        print("구분:", item.get("구분"))
        print("설명:", item.get("설명"))
        print("목표:", item.get("목표 명"))
        print("담당자:", item.get("담당자"))

    print("\nWBS 읽기 테스트 완료!")


if __name__ == "__main__":
    main()
