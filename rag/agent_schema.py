from typing import Literal, TypedDict

QuestionType = Literal[
    "GAME",
    "GUESS",
    "ANSWER",
    "HINT",
    "INTRO",
    "OFF_TOPIC",
    "INJECTION",
]

AgentStatus = Literal["success", "blocked"]


class AgentState(TypedDict):
    room_id: str
    scenario_id: int  # 추가: MySQL games.id

    message: str
    problem: str
    truth: str

    question_type: QuestionType
    answer: str
    status: AgentStatus

    hints: list[str]
    used_hints: list[str]

    consume_question: bool