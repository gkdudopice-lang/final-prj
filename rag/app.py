
import os
from typing import Literal

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from pdf_reader import router as pdf_router
from agent_graph import agent_graph

load_dotenv()

app = FastAPI(
    title="Mystery Game AI Agent API",
    description="LangGraph 기반 바다거북스프 추리게임 AI Agent",
    version="3.0.0",
)

# 기존 PDF API 유지
app.include_router(pdf_router)


# ==========================================
# Agent 요청 DTO
# ==========================================
class AgentChatRequest(BaseModel):
    roomId: str
    gameId: int # 추가 :MYSQL gmaes.id

    message: str = Field(min_length=1)
    problem: str = Field(min_length=1)
    truth: str = Field(min_length=1)


    # 추후 MongoDB 연동 시 사용할 힌트
    hints: list[str] = Field(default_factory=list)

    # 기존에 제공한 힌트
    usedHints: list[str] = Field(default_factory=list)


# ==========================================
# Agent 응답 DTO
# ==========================================
class AgentChatResponse(BaseModel):
    status: Literal["success", "blocked"]
    roomId: str
    answer: str

    # LangGraph 분류 결과
    questionType: str

    # 질문 횟수 차감 여부
    consumeQuestion: bool

    # 정답 판정 여부 (정답 제출/추측이 아닌 질문에서는 False)
    isCorrect: bool = False

    # 제공한 힌트 기록
    usedHints: list[str]


# ==========================================
# 기본 API
# ==========================================
@app.get("/")
def home():
    return {
        "message": "Mystery Game LangGraph AI Agent is running"
    }


@app.get("/health")
def health():
    return {"status": "ok"}


# ==========================================
# LangGraph Agent API
# ==========================================
@app.post(
    "/agent/chat",
    response_model=AgentChatResponse,
)
def agent_chat(request: AgentChatRequest):

    try:
        # LangGraph 초기 상태
        initial_state = {
            "room_id": request.roomId,
            "scenario_id": request.gameId, #추가
            "message": request.message,
            "problem": request.problem,
            "truth": request.truth,
            "hints": request.hints,
            "used_hints": request.usedHints,
            "question_type": "GAME",
            "answer": "",
            "status": "success",
            "consume_question": False,
            "is_correct": False,
        }

        # LangGraph 실행
        result = agent_graph.invoke(initial_state)

        status = result.get("status")
        answer = result.get("answer")

        # 결과 검증
        if status not in {"success", "blocked"}:
            raise HTTPException(
                status_code=502,
                detail="AI Agent 응답 상태가 올바르지 않습니다.",
            )

        if not isinstance(answer, str) or not answer.strip():
            raise HTTPException(
                status_code=502,
                detail="AI Agent 답변이 비어 있습니다.",
            )

        is_correct = result.get("is_correct", False)
        if not isinstance(is_correct, bool):
            raise HTTPException(
                status_code=502,
                detail="AI Agent 정답 판정 값이 올바르지 않습니다.",
            )

        return AgentChatResponse(
            status=status,
            roomId=request.roomId,
            answer=answer.strip(),
            questionType=result.get("question_type", "GAME"),
            consumeQuestion=result.get("consume_question", False),
            isCorrect=is_correct,
            usedHints=result.get("used_hints", []),
        )

    except HTTPException:
        raise


    except Exception as e:

        import traceback

        print(f"[Agent 오류] {type(e).__name__}: {e}")

        traceback.print_exc()

        raise HTTPException(

            status_code=500,

            detail="AI Agent 응답 생성 실패"

        ) from e