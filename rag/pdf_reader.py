
import re
from fastapi import APIRouter, Request, HTTPException
from pypdf import PdfReader
from io import BytesIO
from urllib.parse import unquote_plus

router = APIRouter()


def extract_pdf_text(pdf_file: bytes) -> str:
    """PDF 파일에서 텍스트를 추출합니다."""
    reader = PdfReader(BytesIO(pdf_file))

    pages = []
    for page in reader.pages:
        text = page.extract_text() or ""
        if text.strip():
            pages.append(text.strip())

    full_text = "\n".join(pages).strip()

    if not full_text:
        raise ValueError("PDF에서 추출된 텍스트가 없습니다.")

    return full_text


def parse_game_text(raw_text: str) -> dict:
    """제목, 문제, 전말 항목을 추출합니다."""
    title_match = re.search(
        r"제목\s*[:：]\s*(.+?)(?=\r?\n|$)", raw_text
    )

    problem_match = re.search(
        r"문제\s*[:：]\s*(.+?)(?=\r?\n\s*전말\s*[:：]|\Z)",
        raw_text,
        re.S
    )

    truth_match = re.search(
        r"전말\s*[:：]\s*(.+?)\Z",
        raw_text,
        re.S
    )

    if not (title_match and problem_match and truth_match):
        raise ValueError(
            "'제목', '문제', '전말' 항목을 모두 찾지 못했습니다."
        )

    title = title_match.group(1).strip()
    problem = problem_match.group(1).strip()
    truth = truth_match.group(1).strip()

    if not title or not problem or not truth:
        raise ValueError(
            "'제목', '문제', '전말' 중 비어 있는 항목이 있습니다."
        )

    return {
        "title": title,
        "problem": problem,
        "truth": truth
    }


@router.post("/api/parse-pdf")
async def parse_pdf(request: Request):
    """업로드된 PDF를 분석하고 게임 데이터를 반환합니다."""

    file_name = unquote_plus(request.headers.get("X-Filename", "scenario.pdf"))

    if not file_name.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="PDF 파일만 업로드할 수 있습니다."
        )

    try:
        pdf_data = b""

        async for chunk in request.stream():
            print("Python received chunk:", len(chunk))
            pdf_data += chunk

        print("Python Headers:", dict(request.headers))
        print("Python Content-Length:", request.headers.get("content-length"))
        print("Python PDF byte length:", len(pdf_data))

        if not pdf_data:
            raise ValueError("업로드된 PDF가 비어 있습니다.")

        raw_text = extract_pdf_text(pdf_data)
        parsed = parse_game_text(raw_text)

        return {
            "title": parsed["title"],
            "problem": parsed["problem"],
            "truth": parsed["truth"],
            "sourceFile": file_name
        }

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"PDF 처리 중 오류가 발생했습니다: {str(e)}"
        )