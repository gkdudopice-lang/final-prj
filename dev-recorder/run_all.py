"""Run Git WBS and MySQL schema WBS collectors sequentially.

Examples:
    python run_all.py
    python run_all.py --write
    python run_all.py --write --limit 20

The script stops on the first failure. Each child script retains its own
backup, duplicate checking, and snapshot behavior.
"""
import argparse
import subprocess
import sys
from pathlib import Path

BASE = Path(__file__).resolve().parent


def run(label: str, script: str, arguments: list[str]) -> bool:
    path = BASE / script
    if not path.is_file():
        print(f"[파일 없음] {path}", flush=True)
        return False
    cmd = [sys.executable, str(path), *arguments]
    print(f"\n{'=' * 60}\n[{label}] 시작: {script}\n{'=' * 60}", flush=True)
    result = subprocess.run(cmd, cwd=BASE, check=False)
    if result.returncode != 0:
        print(f"[실패] {label}: 종료 코드 {result.returncode}", flush=True)
        return False
    print(f"[완료] {label}", flush=True)
    return True


def main() -> int:
    parser = argparse.ArgumentParser(description="Git + MySQL 개발 기록 통합 실행")
    parser.add_argument("--write", action="store_true", help="Google Sheets에 실제 기록")
    parser.add_argument("--limit", type=int, default=20, help="검사할 최신 Git 커밋 수 (기본 20)")
    args = parser.parse_args()
    if args.limit < 1:
        parser.error("--limit은 1 이상이어야 합니다.")

    git_args = ["--limit", str(args.limit)]
    db_args = ["--status"]
    if args.write:
        git_args.append("--write")
        db_args = ["--write"]
    else:
        print("[미리보기 모드] Google Sheets 기록 및 DB 스냅샷 변경 없음", flush=True)

    # Git first, DB second. A failure stops the pipeline; it does not undo
    # a previously successful step.
    if not run("Git WBS", "run_ai_wbs_sheet.py", git_args):
        return 1
    if not run("DATABASE WBS", "db_wbs_tracker.py", db_args):
        return 1
    print("\n[통합 실행 완료] Git 및 DATABASE 단계 정상 종료", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
