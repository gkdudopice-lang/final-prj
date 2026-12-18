
from datetime import datetime

from git import Repo

from collector.git_collector import (
    PROJECT_PATH,
    AUTHOR_MAPPING,
    AUTHOR_NAME_MAPPING,
    get_change_type
)

from ai.report_generator import generate_report
from ai.wbs_matcher import (
    find_wbs_candidates,
    print_match_result
)
from google_sheets import get_todo_template


# ==========================================
# 테스트 설정
# ==========================================

# 팀원별 최근 커밋 최대 2개
# 정상 동작 확인 후 5로 변경 가능
TEST_LIMIT = 2


# ==========================================
# 모든 브랜치에서 팀원별 커밋 수집
# ==========================================

def collect_recent_test_commits():

    repo = Repo(PROJECT_PATH)

    selected = []

    author_counts = {
        name: 0
        for name in set(AUTHOR_MAPPING.values())
    }

    # 모든 Git 참조의 커밋 조회
    # 동일한 SHA는 중복 수집하지 않음
    
    for commit in repo.iter_commits("--all"):

        # Merge Commit 제외
        if len(commit.parents) > 1:
            continue

        email = (
            commit.author.email or ""
        ).strip().lower()

        # 정상 이메일로 작성자 확인
        author = AUTHOR_MAPPING.get(email)

        # 잘못 저장된 작성자 정보 보정
        if author is None:
            author = AUTHOR_NAME_MAPPING.get(
                (commit.author.name.strip(), email)
            )

        # 등록되지 않은 작성자 제외
        if author is None:
            continue

        # 팀원별 제한 적용
        if author_counts[author] >= TEST_LIMIT:
            continue

        selected.append((commit, author, email))
        author_counts[author] += 1

        # 모든 팀원 수집 완료
        if all(
            count >= TEST_LIMIT
            for count in author_counts.values()
        ):
            break
                # 수집한 커밋 정보를 저장할 리스트
    results = []



    # ======================================
    # Git 커밋 상세 정보 생성
    # ======================================

    for commit, author, email in selected:

        files = []
        diff_contents = []

        if commit.parents:

            parent = commit.parents[0]

            diffs = parent.diff(
                commit,
                create_patch=True
            )

            for diff in diffs:

                path = diff.b_path or diff.a_path

                if not path:
                    continue

                stats = commit.stats.files.get(
                    path, {}
                )

                files.append({
                    "path": path,
                    "change_type": get_change_type(diff),
                    "insertions": stats.get(
                        "insertions", 0
                    ),
                    "deletions": stats.get(
                        "deletions", 0
                    )
                })

                patch = diff.diff.decode(
                    "utf-8",
                    errors="replace"
                )

                if patch:
                    diff_contents.append(
                        f"\n===== FILE: {path} =====\n"
                        f"{patch}"
                    )

        else:

            patch = repo.git.show(
                "--format=",
                "--root",
                "--patch",
                commit.hexsha
            )

            diff_contents.append(patch)

            for path, stats in (
                commit.stats.files.items()
            ):

                files.append({
                    "path": path,
                    "change_type": "ADD",
                    "insertions": stats.get(
                        "insertions", 0
                    ),
                    "deletions": stats.get(
                        "deletions", 0
                    )
                })

        diff_text = "\n".join(diff_contents)

        results.append({
            "hash": commit.hexsha,
            "short_hash": commit.hexsha[:7],
            "author": author,
            "author_email": email,
            "date": datetime.fromtimestamp(
                commit.committed_date
            ).strftime("%Y-%m-%d %H:%M:%S"),
            "message": commit.message.strip(),
            "files": files,
            "diff": diff_text,
            "diff_length": len(diff_text)
        })

    return results


# ==========================================
# 실제 WBS 매칭 테스트
# ==========================================

def run_test():

    print("=" * 60)
    print("실제 Git + Ollama + WBS 매칭 테스트")
    print("=" * 60)

    # 1. WBS 조회
    print("\n[1/3] 실제 WBS 조회")

    wbs_list = get_todo_template()

    print(f"WBS 조회 항목: {len(wbs_list)}개")

    if not wbs_list:
        print("[중단] WBS 데이터가 없습니다.")
        return

    # 2. Git 조회
    print("\n[2/3] Git 커밋 조회")

    commits = collect_recent_test_commits()

    print(f"\n테스트 커밋: {len(commits)}개")

    if not commits:
        print("[중단] 분석할 커밋이 없습니다.")
        return

    # 3. Ollama 분석 및 WBS 매칭
    print("\n[3/3] AI 분석 및 WBS 매칭")

    success_count = 0
    failure_count = 0

    for index, commit in enumerate(
        commits,
        start=1
    ):

        print("\n" + "=" * 60)

        print(
            f"[{index}/{len(commits)}] "
            f"{commit['short_hash']}"
        )

        print(f"작성자: {commit['author']}")
        print(f"메시지: {commit['message']}")
        print(f"변경 파일: {len(commit['files'])}개")

        report = generate_report(commit)

        if report is None:
            print("[실패] AI 분석 결과 없음")
            failure_count += 1
            continue

        print("\n[AI 분석 결과]")

        print(
            f"작업 유형: "
            f"{report.get('work_type', '')}"
        )
        print(
            f"주요 작업: "
            f"{report.get('main_task', '')}"
        )
        print(
            f"개발 목적: "
            f"{report.get('purpose', '')}"
        )
        print(
            f"테스트 결과: "
            f"{report.get('test_result', '')}"
        )

        print("\n[코드 변경 내용]")

        for change in report.get(
            "code_changes", []
        ):
            print(f"- {change}")

        result = find_wbs_candidates(
            report,
            wbs_list
        )

        print_match_result(result)

        print(
            "\n[최종 상태] "
            + result.get(
                "match_status",
                "UNKNOWN"
            )
        )

        success_count += 1

    print("\n" + "=" * 60)
    print("실제 WBS 매칭 테스트 종료")
    print("=" * 60)

    print(f"분석 성공: {success_count}개")
    print(f"분석 실패: {failure_count}개")
    print("Google Sheets 개발 기록 변경 없음")
    print("Git 수집 기준점 변경 없음")


if __name__ == "__main__":
    run_test()
