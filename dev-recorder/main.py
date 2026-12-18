
from collector.git_collector import (
    collect_commits,
    update_checkpoint
)

from ai.report_generator import generate_report
from google_sheets import append_commit_record


def main():
    print("=" * 60)
    print("Git 개발 기록 자동 분석 시작")
    print("=" * 60)

    # 최초 커밋부터 전체 이력 조회
    commits = collect_commits(from_beginning=True)

    if not commits:
        print("수집할 커밋이 없습니다.")
        return

    saved_count = 0

    for index, commit in enumerate(commits, start=1):
        print(f"\n[{index}/{len(commits)}] 커밋 분석 중")
        print("커밋:", commit["short_hash"])
        print("메시지:", commit["message"])

        # AI 분석
        report = generate_report(commit)

        if not report:
            raise RuntimeError(
                f"AI 보고서 생성 실패: {commit['short_hash']}"
            )

        print("\n========== AI 개발 보고서 ==========")
        print(report)

        # Google Sheets 저장
        saved = append_commit_record(commit, report)

        if saved:
            saved_count += 1

    # 모든 커밋 처리가 끝난 뒤 기준점 갱신
    update_checkpoint()

    print("\n" + "=" * 60)
    print("Git 개발 기록 자동 분석 완료")
    print("전체 수집 대상:", len(commits))
    print("신규 저장:", saved_count)
    print("=" * 60)


if __name__ == "__main__":
    main()
