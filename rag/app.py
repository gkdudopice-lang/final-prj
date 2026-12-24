
from datetime import datetime
from pydantic import BaseModel
from database.mongodb import (
    check_mongodb_connection,
    chat_collection,
)
import os
from dotenv import load_dotenv
from openai import OpenAI
from fastapi import FastAPI, HTTPException, Request


app = FastAPI(
    title="Mystery Game RAG API",
    description="AI 미스터리 게임 RAG 서버",
    version="1.0.0",
)
load_dotenv()

openai_client = OpenAI(
    api_key=os.getenv("OPENAI_API_KEY")
)

OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4.1-mini")

# Spring Boot에서 전달하는 채팅 데이터
class ChatIndexRequest(BaseModel):
    message: str
    roomId: str
    sender: str
    messageId: int
    sentAt: datetime

# AI Agent 질문 데이터
class AgentChatRequest(BaseModel):
    roomId: str
    message: str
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

# AI Agent 채팅
@app.post("/agent/chat")
def agent_chat(request: AgentChatRequest):
    try:
        response = openai_client.responses.create(
            model=OPENAI_MODEL,
            instructions=(
                "너는 멀티플레이 추리게임의 AI Agent다. "
                "플레이어의 질문에 한국어로 답변한다. "
                "친절하고 간결하게 답변하되, "
                "확인되지 않은 사건 정보나 단서를 임의로 만들어내지 않는다."
            ),
            input=request.message,
            max_output_tokens=300
        )

        answer = response.output_text

        return {
            "status": "success",
            "roomId": request.roomId,
            "answer": answer
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"AI Agent 응답 생성 실패: {str(e)}"
        )


