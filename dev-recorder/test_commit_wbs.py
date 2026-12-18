
from collector.git_collector import collect_commits
from ai.report_generator import generate_report
from ai.wbs_matcher import find_wbs_candidates, print_match_result
from google_sheets import get_todo_template


def main():

    print("=" * 60)
    print("실제 Git 커밋 1개 + WBS 매칭 테스트")
    print("=" * 60)

    # 1. Git 커밋 하나 수집
    print("\n[1/4] Git 커밋 수집")

    commits = collect_commits(
        limit=1,
        from_beginning=True
    )

    if not commits:
        print("수집할 팀원 커밋이 없습니다.")
        return

    commit = commits[0]

    print("\n수집된 커밋:")
    print("작성자:", commit["author"])
    print("커밋:", commit["short_hash"])
    print("메시지:", commit["message"])
    print("변경 파일:", len(commit["files"]), "개")

    # 2. Ollama AI 분석
    print("\n[2/4] AI 분석")

    report = generate_report(commit)

    if not report:
        raise RuntimeError(
            "AI 분석 실패. WBS 매칭을 중단합니다."
        )

    print("\nAI 분석 결과:")
    print("작업 구분:", report["work_type"])
    print("주요 작업:", report["main_task"])
    print("개발 목적:", report["purpose"])
    print("변경 파일:", len(report.get("files", [])), "개")

    # 3. 실제 WBS 읽기
    print("\n[3/4] 실제 WBS 조회")

    wbs_list = get_todo_template()

    if not wbs_list:
        raise RuntimeError(
            "Google Sheets에서 WBS를 가져오지 못했습니다."
        )

    work_items = []

    for item in wbs_list:

        description = str(
            item.get("설명", "")
        ).strip()

        target = str(
            item.get("목표 명", "")
        ).strip()

        if description or target:
            work_items.append(item)

    print("전체 WBS:", len(wbs_list))
    print("실제 업무 항목:", len(work_items))

    # 4. WBS 매칭
    print("\n[4/4] WBS 매칭")

    result = find_wbs_candidates(
        report,
        work_items
    )

    print_match_result(result)

    print("\n" + "=" * 60)
    print("실제 커밋 WBS 매칭 테스트 완료")
    print("Google Sheets 수정: 없음")
    print("Git 기준점 변경: 없음")
    print("=" * 60)


if __name__ == "__main__":
    main()
