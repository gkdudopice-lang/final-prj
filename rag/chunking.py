from database.mongodb import scenario_chunks_collection


def save_scenario_chunks(
    scenario_id: int,
    title: str,
    problem: str,
    source_file: str
):
    # 공개 정보(problem)만 청킹
    chunks = split_text(problem)

    documents = []

    for index, chunk in enumerate(chunks):
        documents.append({
            "scenarioId": scenario_id,
            "title": title,
            "chunkIndex": index,
            "content": chunk,
            "source": source_file
        })

    if documents:
        scenario_chunks_collection.insert_many(documents)

    return len(documents)