
from pathlib import Path
import re

import pymupdf

from database.mongodb import (
    scenario_chunks_collection,
    check_mongodb_connection
)
from embedding import create_embedding


# PDF 경로
BASE_DIR = Path(__file__).resolve().parent
PDF_PATH = BASE_DIR / "game kub(1).pdf"

SCENARIO_ID = 1


def split_text(text: str, chunk_size=400, overlap=50):
    if chunk_size <= 0 or not 0 <= overlap < chunk_size:
        raise ValueError("chunk_size 또는 overlap 값이 잘못되었습니다.")

    chunks = []
    start = 0

    while start < len(text):
        end = min(start + chunk_size, len(text))
        chunk = text[start:end].strip()

        if chunk:
            chunks.append(chunk)

        if end == len(text):
            break

        start = end - overlap

    return chunks


def extract_pdf_text(pdf_path):
    with pymupdf.open(pdf_path) as pdf:
        return "\n".join(
            page.get_text(sort=True)
            for page in pdf
        )


def parse_scenario(text):
    text = re.sub(r"\s+", " ", text).strip()

    match = re.search(
        r"제목\s*:\s*(.*?)\s*"
        r"문제\s*:\s*(.*?)\s*"
        r"전말\s*:\s*(.*)",
        text,
        re.DOTALL
    )

    if not match:
        raise ValueError(
            "PDF에서 제목, 문제, 전말을 찾지 못했습니다."
        )

    return {
        "title": match.group(1).strip(),
        "problem": match.group(2).strip(),
        "truth": match.group(3).strip()
    }


def save_scenario_chunks(
    scenario_id: int,
    title: str,
    problem: str,
    source_file: str,
    truth: str = None
):
    documents = []

    for section_type, section_text in [
        ("problem", problem),
        ("truth", truth)
    ]:
        if not section_text:
            continue

        chunks = split_text(section_text)

        for index, chunk in enumerate(chunks):
            documents.append({
                "scenarioId": scenario_id,
                "title": title,
                "type": section_type,
                "chunkIndex": index,
                "content": chunk,
                "embedding": create_embedding(chunk),
                "source": source_file
            })

    if not documents:
        raise ValueError("저장할 청크가 없습니다.")

    # 같은 시나리오를 재실행할 때 중복 저장 방지
    scenario_chunks_collection.delete_many({
        "scenarioId": scenario_id,
        "source": source_file
    })

    result = scenario_chunks_collection.insert_many(documents)

    return len(result.inserted_ids)


def main():
    print("PDF 청킹 시작")

    if not PDF_PATH.exists():
        raise FileNotFoundError(
            f"PDF 파일이 없습니다: {PDF_PATH}"
        )

    if not check_mongodb_connection():
        raise ConnectionError("MongoDB 연결 실패")

    text = extract_pdf_text(PDF_PATH)
    scenario = parse_scenario(text)

    print("시나리오:", scenario["title"])

    count = save_scenario_chunks(
        scenario_id=SCENARIO_ID,
        title=scenario["title"],
        problem=scenario["problem"],
        truth=scenario["truth"],
        source_file=PDF_PATH.name
    )

    print("저장된 청크 수:", count)
    print("MongoDB Atlas 저장 완료")


if __name__ == "__main__":
    main()
