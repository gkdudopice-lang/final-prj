from sentence_transformers import SentenceTransformer

# 무료 한국어 지원 임베딩 모델
MODEL_NAME = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"

# 모델은 한 번만 로딩
model = SentenceTransformer(MODEL_NAME)


def create_embedding(text: str) -> list[float]:
    if not text or not text.strip():
        raise ValueError("임베딩할 텍스트가 비어 있습니다.")

    embedding = model.encode(text)

    return embedding.tolist()