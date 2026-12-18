
from git import Repo
from pathlib import Path
from datetime import datetime
import json

# ==================================================
# 기본 설정
# ==================================================

PROJECT_PATH = Path(r"D:\dev\final-prj")

STATE_PATH = (
    Path(__file__).resolve().parent.parent
    / "data"
    / "git_state.json"
)


# Git 이메일 기준 팀원 매핑
AUTHOR_MAPPING = {
    # 심규민
    "rbals217@naver.com": "심규민",
    "80669382+rbals217@users.noreply.github.com": "심규민",

    # 이하영
    "dkdudopice@gmail.com": "이하영",
    "gkdudopice@gmail.com": "이하영",

    # 김민경
    "abckkk123@naver.com": "김민경",
    "mg5461196@gmail.com": "김민경",

    # 김유빈
    "kimyubin901@naver.com": "김유빈",

    # 이도윤
    "piguy0725@gmail.com": "이도윤",
}

# 잘못 설정된 Git 작성자 정보 보정
AUTHOR_NAME_MAPPING = {
    ("사용자이름", "이메일주소"): "이도윤",
}


# 전체 수집 여부와 관계없이 마지막으로 스캔한 HEAD
_pending_checkpoint_hash = None


# ==================================================
# Git 변경 유형
# ==================================================

def get_change_type(diff):
    if diff.new_file:
        return "ADD"

    if diff.deleted_file:
        return "DELETE"

    if diff.renamed_file:
        return "RENAME"

    return "MODIFY"


# ==================================================
# 수집 기준점 관리
# ==================================================

def load_state():
    if not STATE_PATH.exists():
        return None

    with open(STATE_PATH, "r", encoding="utf-8") as file:
        return json.load(file)


def save_state(commit_hash):
    STATE_PATH.parent.mkdir(parents=True, exist_ok=True)

    state = {
        "last_collected_head": commit_hash,
        "updated_at": datetime.now().strftime(
            "%Y-%m-%d %H:%M:%S"
        )
    }

    with open(STATE_PATH, "w", encoding="utf-8") as file:
        json.dump(
            state,
            file,
            ensure_ascii=False,
            indent=4
        )

    print(f"[Git] 수집 기준점 저장: {commit_hash[:7]}")


def update_checkpoint():
    """
    모든 커밋 분석 및 기록이 성공한 후 호출한다.

    limit을 사용한 부분 수집에서는 기준점 갱신을 허용하지 않는다.
    """

    global _pending_checkpoint_hash

    if _pending_checkpoint_hash is None:
        raise RuntimeError(
            "기준점을 갱신할 수 없습니다. "
            "전체 커밋 수집이 완료됐는지 확인하세요."
        )

    save_state(_pending_checkpoint_hash)

    _pending_checkpoint_hash = None


# ==================================================
# 커밋 수집
# ==================================================

def collect_commits(limit=None, from_beginning=False):
    """
    from_beginning=True:
        최초 커밋부터 전체 이력 조회

    from_beginning=False:
        마지막 수집 기준점 이후 커밋 조회

    limit:
        테스트용 최대 커밋 수.
        limit 사용 시 기준점 자동 갱신 불가.

    모든 팀원의 커밋 수집.
    Merge Commit 및 등록되지 않은 작성자는 제외.
    """

    global _pending_checkpoint_hash

    _pending_checkpoint_hash = None

    repo = Repo(PROJECT_PATH)
    current_head = repo.head.commit

    # ----------------------------------------------
    # 조회 범위 결정
    # ----------------------------------------------

    if from_beginning:
        print("[Git] 최초 커밋부터 전체 이력 조회")

        all_commits = list(repo.iter_commits("HEAD"))

    else:
        state = load_state()

        if state is None:
            save_state(current_head.hexsha)

            print("[Git] 최초 기준점 설정 완료")
            print(
                "[Git] 다음 실행부터 새로운 커밋을 수집합니다."
            )

            return []

        baseline_hash = state["last_collected_head"]
        baseline = repo.commit(baseline_hash)

        if not repo.is_ancestor(baseline, current_head):
            raise RuntimeError(
                "기존 기준점이 현재 Git 이력에 없습니다."
            )

        all_commits = list(
            repo.iter_commits(
                f"{baseline.hexsha}..HEAD"
            )
        )

    # 오래된 커밋부터 처리
    all_commits.reverse()

    # limit은 전체 커밋 목록에 적용
    is_full_collection = limit is None

    if limit is not None:
        all_commits = all_commits[:limit]

    results = []

    print(f"\n[Git] 조회 커밋 수: {len(all_commits)}개")

    # ----------------------------------------------
    # 커밋별 분석 자료 수집
    # ----------------------------------------------

    for commit in all_commits:

        author_email = (
            commit.author.email or ""
        ).strip().lower()

        author_name = AUTHOR_MAPPING.get(author_email)

        # 팀원 외 작성자 제외
        if author_name is None:
            author_name = AUTHOR_NAME_MAPPING.get(
        (commit.author.name.strip(), author_email)
    )

        # Merge Commit 제외
        if len(commit.parents) > 1:
            print(
                f"[Merge 제외] "
                f"{commit.hexsha[:7]} | {author_name}"
            )
            continue

        commit_info = {
            "hash": commit.hexsha,
            "short_hash": commit.hexsha[:7],

            "author": author_name,
            "author_email": author_email,

            "date": datetime.fromtimestamp(
                commit.committed_date
            ).strftime("%Y-%m-%d %H:%M:%S"),

            "message": commit.message.strip(),

            "is_merge_commit": False,
            "parent_count": len(commit.parents),

            "parent_hashes": [
                parent.hexsha[:7]
                for parent in commit.parents
            ],

            "diff_base": (
                "first_parent"
                if commit.parents
                else "root"
            ),

            "files": [],
            "diff": "",
            "diff_length": 0
        }

        diff_contents = []

        # ------------------------------------------
        # 일반 커밋
        # ------------------------------------------

        if commit.parents:

            parent = commit.parents[0]

            diffs = parent.diff(
                commit,
                create_patch=True
            )

            for diff in diffs:

                file_path = (
                    diff.b_path or diff.a_path
                )

                stats = commit.stats.files.get(
                    file_path,
                    {}
                )

                file_info = {
                    "path": file_path,
                    "change_type": get_change_type(diff),
                    "insertions": stats.get(
                        "insertions", 0
                    ),
                    "deletions": stats.get(
                        "deletions", 0
                    )
                }

                commit_info["files"].append(
                    file_info
                )

                patch = diff.diff.decode(
                    "utf-8",
                    errors="replace"
                )

                if patch:
                    diff_contents.append(
                        f"\n===== FILE: {file_path} =====\n"
                        f"{patch}"
                    )

        # ------------------------------------------
        # 최초 커밋
        # ------------------------------------------

        else:

            patch = repo.git.show(
                "--format=",
                "--root",
                "--patch",
                commit.hexsha
            )

            diff_contents.append(patch)

            for file_path, stats in (
                commit.stats.files.items()
            ):

                commit_info["files"].append({
                    "path": file_path,
                    "change_type": "ADD",
                    "insertions": stats["insertions"],
                    "deletions": stats["deletions"]
                })

        # ------------------------------------------
        # 최종 데이터 저장
        # ------------------------------------------

        commit_info["diff"] = "\n".join(
            diff_contents
        )

        commit_info["diff_length"] = len(
            commit_info["diff"]
        )

        results.append(commit_info)

        print(
            f"[수집 대상] "
            f"{commit_info['short_hash']} | "
            f"작성자: {author_name} | "
            f"변경 파일: {len(commit_info['files'])}개 | "
            f"메시지: {commit_info['message']}"
        )

    print("\n" + "=" * 55)
    print(f"[Git] 전체 조회: {len(all_commits)}개")
    print(f"[Git] 최종 수집 대상: {len(results)}개")
    print("=" * 55)

    # 전체 조회일 때만 기준점 갱신 예약
    if is_full_collection:
        _pending_checkpoint_hash = current_head.hexsha
    else:
        print(
            "[Git] 부분 수집 모드: "
            "기준점 갱신이 비활성화됐습니다."
        )

    return results
