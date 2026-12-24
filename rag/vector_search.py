
from embedding import create_embedding
from database.mongodb import scenario_chunks_collection


VECTOR_INDEX_NAME = "scenario_vector_index"


def search_scenario(
    scenario_id: int,
    question: str,
    limit: int = 3
):
    """특정 시나리오의 공개 청크에서 관련 정보를 검색한다."""

    # 1. 사용자 질문을 임베딩
    question_embedding = create_embedding(question)

    # 2. MongoDB Vector Search
    pipeline = [
        {
            "$vectorSearch": {
                "index": VECTOR_INDEX_NAME,
                "path": "embedding",
                "queryVector": question_embedding,
                "numCandidates": max(limit * 10, 100),
                "limit": limit,
                "filter": {
                    "scenarioId": scenario_id
                }
            }
        },
        {
            "$project": {
                "_id": 0,
                "scenarioId": 1,
                "chunkIndex": 1,
                "content": 1,
                "score": {
                    "$meta": "vectorSearchScore"
                }
            }
        }
    ]

    return list(scenario_chunks_collection.aggregate(pipeline))


if __name__ == "__main__":
    question = "강민혁의 21시 12분 알리바이는 확실한가요?"

    results = search_scenario(
        scenario_id=1,
        question=question,
        limit=3
    )

    print(f"\n질문: {question}")
    print(f"검색 결과: {len(results)}개\n")

    for i, result in enumerate(results, start=1):
        print(f"===== 검색 결과 {i} =====")
        print(f"청크 번호: {result['chunkIndex']}")
        print(f"유사도 점수: {result['score']:.4f}")
        print(f"내용:\n{result['content']}")
        print()
