
import re
from fastapi import APIRouter, Request, HTTPException
from pypdf import PdfReader
from io import BytesIO
from urllib.parse import unquote_plus
from typing import Optional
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


from uuid import uuid4

from chunking import save_scenario_chunks


@router.post("/api/scenario/upload")
async def upload_scenario(request: Request):
    """
    PDF 업로드 -> 청킹 -> 임베딩 -> MongoDB 저장
    """

    file_name = unquote_plus(
        request.headers.get("X-Filename", "scenario.pdf")
    )

    if not file_name.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="PDF 파일만 업로드할 수 있습니다."
        )

    try:
        pdf_data = await request.body()

        if not pdf_data:
            raise ValueError("업로드된 PDF가 비어 있습니다.")

        # 1. PDF 텍스트 추출
        raw_text = extract_pdf_text(pdf_data)

        # 2. 제목 / 문제 / 전말 분리
        scenario = parse_game_text(raw_text)

        # 3. Spring Boot에서 전달한 Games.id 확인
        game_id = request.headers.get("X-Game-Id")

        if game_id is not None:
            try:
                game_id_int = int(game_id)
            except ValueError:
                raise ValueError("X-Game-Id는 숫자여야 합니다.")

            if game_id_int <= 0:
                raise ValueError("X-Game-Id는 1 이상의 숫자여야 합니다.")

            scenario_id = str(game_id_int)
        else:
            # 기존 단독 PDF 업로드 기능 유지
            scenario_id = str(uuid4())

        # 4. 청킹 / 임베딩 / MongoDB 저장
        chunk_count = save_scenario_chunks(
            scenario_id=scenario_id,
            title=scenario["title"],
            problem=scenario["problem"],
            truth=scenario["truth"],
            source_file=file_name
        )

        return {
            "status": "success",
            "scenarioId": scenario_id,
            "title": scenario["title"],
            "chunkCount": chunk_count,
            "embeddingDimension": 384
        }

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"시나리오 저장 실패: {str(e)}"
        )