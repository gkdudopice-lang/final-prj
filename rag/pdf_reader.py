import json
import re
from pathlib import Path
from urllib import error, request
from pypdf import PdfReader

SPRING_API_URL = "http://localhost:8111/api/games/turtle-soup"
PDF_PATH = "story1.pdf"


def extract_pdf_text(pdf_path: str) -> str:
    """pypdf로 1게임 1PDF 텍스트를 추출합니다."""
    reader = PdfReader(pdf_path)
    pages = []
    for page in reader.pages:
        text = page.extract_text() or ""
        if text.strip():
            pages.append(text.strip())
    full_text = "\n".join(pages).strip()
    if not full_text:
        raise ValueError("PDF에서 추출된 텍스트가 없습니다.")
    return full_text


def parse_game_text(raw_text: str) -> dict[str, str]:
    """제목, 문제, 전말 항목을 추출합니다."""
    title_match = re.search(r"제목\s*[:：]\s*(.+?)(?=\r?\n|$)", raw_text)
    problem_match = re.search(
        r"문제\s*[:：]\s*(.+?)(?=\r?\n\s*전말\s*[:：]|\Z)", raw_text, re.S
    )
    truth_match = re.search(r"전말\s*[:：]\s*(.+?)\Z", raw_text, re.S)

    if not (title_match and problem_match and truth_match):
        raise ValueError("'제목', '문제', '전말' 항목을 모두 찾지 못했습니다.")

    title = title_match.group(1).strip()
    problem = problem_match.group(1).strip()
    truth = truth_match.group(1).strip()

    if not title or not problem or not truth:
        raise ValueError("'제목', '문제', '전말' 중 비어 있는 항목이 있습니다.")

    return {
        "title": title,
        "problem": problem,
        "truth": truth,
    }


def post_to_springboot(payload: dict, timeout: int = 10) -> dict:
    """추가 패키지 없이 표준 라이브러리 urllib로 Spring Boot API에 JSON을 전송합니다."""
    body_bytes = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req = request.Request(
        url=SPRING_API_URL,
        data=body_bytes,
        headers={
            "Content-Type": "application/json; charset=utf-8",
            "Accept": "application/json",
        },
        method="POST",
    )

    try:
        with request.urlopen(req, timeout=timeout) as resp:
            resp_text = resp.read().decode("utf-8")
            return json.loads(resp_text) if resp_text else {}
    except error.HTTPError as e:
        err_body = e.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"Spring Boot 응답 오류 ({e.code}): {err_body}") from e
    except error.URLError as e:
        raise RuntimeError(f"Spring Boot 연결 실패 ({SPRING_API_URL}): {e.reason}") from e


def main() -> None:
    pdf_file = Path(PDF_PATH)
    if not pdf_file.exists():
        print(f"PDF 파일을 찾을 수 없습니다: {pdf_file.resolve()}")
        return

    raw_text = extract_pdf_text(str(pdf_file))
    parsed = parse_game_text(raw_text)

    payload = {
        "title": parsed["title"],
        "problem": parsed["problem"],
        "truth": parsed["truth"],
        "sourceFile": pdf_file.name,
    }

    result = post_to_springboot(payload)
    print("MySQL 저장 완료 응답:", result)


if __name__ == "__main__":
    main()