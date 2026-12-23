
from datetime import datetime
from pydantic import BaseModel
from database.mongodb import (
    check_mongodb_connection,
    chat_collection,
)
from fastapi import FastAPI, HTTPException, Request
app = FastAPI(
    title="Mystery Game RAG API",
    description="AI 미스터리 게임 RAG 서버",
    version="1.0.0",
)


# Spring Boot에서 전달하는 채팅 데이터
class ChatIndexRequest(BaseModel):
    message: str
    roomId: str
    sender: str
    messageId: int
    sentAt: datetime
@app.on_event("startup")
def startup_event():
    check_mongodb_connection()

    # messageId 중복 저장 방지
    chat_collection.create_index(
        "messageId",
        unique=True
    )

@app.get("/")
def home():
    return {"message": "Mystery Game RAG Server is running"}

@app.get("/health")
def health():
    return {"status": "ok"}



# 채팅 메시지 색인
@app.post("/index/chat")
def index_chat(request: ChatIndexRequest):
    try:
        chat_data = {
            "messageId": request.messageId,
            "roomId": request.roomId,
            "sender": request.sender,
            "message": request.message,
            "sentAt": request.sentAt,
        }

        result = chat_collection.update_one(
            {"messageId": request.messageId},
            {"$setOnInsert": chat_data},
            upsert=True
        )

        if result.upserted_id is not None:
            print(f"[RAG 색인 성공] messageId={request.messageId}")

            return {
                "status": "success",
                "message": "채팅 메시지 저장 완료",
                "messageId": request.messageId,
            }

        print(f"[RAG 중복 메시지] messageId={request.messageId}")

        return {
            "status": "duplicate",
            "message": "이미 저장된 메시지입니다.",
            "messageId": request.messageId,
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"채팅 메시지 저장 실패: {str(e)}"
        )

