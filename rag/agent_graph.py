
from langgraph.graph import StateGraph, START, END

from agent_schema import AgentState

from agent_nodes import (
    classify_question,
    handle_game,
    handle_guess,
    handle_answer,
    handle_hint,
    handle_intro,
    handle_blocked,
)


# ==========================================
# 질문 유형별 실행 노드 선택
# ==========================================
def route_question(state: AgentState) -> str:
    """질문 분류 결과에 따라 다음 노드 선택"""

    question_type = state["question_type"]

    routes = {
        "GAME": "game",
        "GUESS": "guess",
        "ANSWER": "answer",
        "HINT": "hint",
        "INTRO": "intro",
        "OFF_TOPIC": "blocked",
        "INJECTION": "blocked",
    }

    return routes.get(question_type, "blocked")


# ==========================================
# LangGraph 그래프 구성
# ==========================================
def create_agent_graph():

    builder = StateGraph(AgentState)

    # 노드 등록
    builder.add_node("classify", classify_question)
    builder.add_node("game", handle_game)
    builder.add_node("guess", handle_guess)
    builder.add_node("answer", handle_answer)
    builder.add_node("hint", handle_hint)
    builder.add_node("intro", handle_intro)
    builder.add_node("blocked", handle_blocked)

    # 시작 → 질문 분류
    builder.add_edge(START, "classify")

    # 질문 유형별 분기
    builder.add_conditional_edges(
        "classify",
        route_question,
        {
            "game": "game",
            "guess": "guess",
            "answer": "answer",
            "hint": "hint",
            "intro": "intro",
            "blocked": "blocked",
        },
    )

    # 모든 처리 노드 → 종료
    for node in [
        "game",
        "guess",
        "answer",
        "hint",
        "intro",
        "blocked",
    ]:
        builder.add_edge(node, END)

    return builder.compile()


# ==========================================
# 컴파일된 Agent 그래프
# ==========================================
agent_graph = create_agent_graph()
