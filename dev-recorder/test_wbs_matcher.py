
from ai.wbs_matcher import (
    extract_tokens,
    find_wbs_candidates,
    is_assignee_mismatch,
    print_match_result
)


# ==========================================
# 가상 WBS 데이터
# ==========================================

WBS_LIST = [
    {
        "WBS 순번": "3-2-2",
        "구분": "Entity정리",
        "설명": "ChatRoom",
        "목표 명": "",
        "담당자": "심규민",
        "_row_number": 50
    },
    {
        "WBS 순번": "4-1-1",
        "구분": "Entity 생성",
        "설명": "ChatRoom",
        "목표 명": "",
        "담당자": "심규민",
        "_row_number": 80
    },
    {
        "WBS 순번": "4-1-2",
        "구분": "Entity 생성",
        "설명": "ChatRoomParticipant",
        "목표 명": "",
        "담당자": "심규민",
        "_row_number": 81
    },
    {
        "WBS 순번": "4-2-1",
        "구분": "Repository",
        "설명": "ChatMessageRepository",
        "목표 명": "",
        "담당자": "심규민",
        "_row_number": 90
    },
    {
        "WBS 순번": "5-1-2-3",
        "구분": "Layout-Login",
        "설명": "로그인",
        "목표 명": "",
        "담당자": "김유빈,이도윤",
        "_row_number": 120
    },
    {
        "WBS 순번": "7",
        "구분": "Backend",
        "설명": "",
        "목표 명": "",
        "담당자": "",
        "_row_number": 217
    }
]


# ==========================================
# 테스트 1. CamelCase 및 유사어
# ==========================================

def test_camelcase():

    tokens = extract_tokens("ChatRoom")

    assert "chatroom" in tokens
    assert "채팅방" in tokens

    print("[통과] CamelCase 및 유사어 처리")


# ==========================================
# 테스트 2. 관련 WBS 후보 검색
# ==========================================

def test_chatroom_matching():

    report = {
        "work_type": "Backend",
        "author": "심규민",
        "main_task": "ChatRoom 엔티티 생성",
        "purpose": "채팅방 데이터 관리",
        "code_changes": [
            "ChatRoom 엔티티 생성",
            "roomId 필드 추가"
        ],
        "files": [
            {
                "path": (
                    "backend/src/main/java/"
                    "com/example/backend/entity/"
                    "ChatRoom.java"
                )
            }
        ]
    }

    result = find_wbs_candidates(
        report,
        WBS_LIST
    )

    assert result["candidates"]

    candidate_numbers = [
        item["wbs_no"]
        for item in result["candidates"]
    ]

    assert "4-1-1" in candidate_numbers

    print("[통과] ChatRoom 관련 WBS 검색")

    print_match_result(result)


# ==========================================
# 테스트 3. 복수 담당자
# ==========================================

def test_multiple_assignees():

    assert is_assignee_mismatch(
        "김유빈,이도윤",
        "이도윤"
    ) is False

    assert is_assignee_mismatch(
        "김유빈,이도윤",
        "심규민"
    ) is True

    print("[통과] 복수 담당자 처리")


# ==========================================
# 테스트 4. 빈 WBS 제외
# ==========================================

def test_empty_wbs():

    report = {
        "work_type": "Backend",
        "author": "심규민",
        "main_task": "Backend 기능 개발",
        "purpose": "기능 구현",
        "code_changes": [
            "Backend 기능 추가"
        ],
        "files": [
            {
                "path": "backend/Service.java"
            }
        ]
    }

    result = find_wbs_candidates(
        report,
        WBS_LIST
    )

    numbers = [
        item["wbs_no"]
        for item in result["candidates"]
    ]

    assert "7" not in numbers

    print("[통과] 빈 WBS 항목 제외")


# ==========================================
# 테스트 5. 업무 유형 강제 제외 방지
# ==========================================

def test_work_type_filter():

    report = {
        "work_type": "Config",
        "author": "심규민",
        "main_task": "ChatRoom 엔티티 수정",
        "purpose": "채팅방 기능 개선",
        "code_changes": [
            "ChatRoom 필드 수정"
        ],
        "files": [
            {
                "path": "backend/entity/ChatRoom.java"
            }
        ]
    }

    result = find_wbs_candidates(
        report,
        WBS_LIST
    )

    numbers = [
        item["wbs_no"]
        for item in result["candidates"]
    ]

    assert (
        "4-1-1" in numbers
        or "3-2-2" in numbers
    )

    print("[통과] 업무 유형 강제 제외 방지")


# ==========================================
# 테스트 6. 매칭 점수 범위
# ==========================================

def test_score_range():

    report = {
        "work_type": "Backend",
        "author": "심규민",
        "main_task": "ChatRoom 엔티티 생성",
        "purpose": "채팅방 관리",
        "code_changes": [
            "ChatRoom 엔티티 생성"
        ],
        "files": [
            {
                "path": "backend/entity/ChatRoom.java"
            }
        ]
    }

    result = find_wbs_candidates(
        report,
        WBS_LIST
    )

    for candidate in result["candidates"]:
        assert 0 <= candidate["score"] <= 1

        assert "score_details" in candidate

    print("[통과] 매칭 점수 범위 및 세부 점수")


# ==========================================
# 테스트 실행
# ==========================================

if __name__ == "__main__":

    print("\n========== WBS 매칭 테스트 ==========\n")

    test_camelcase()
    test_chatroom_matching()
    test_multiple_assignees()
    test_empty_wbs()
    test_work_type_filter()
    test_score_range()

    print("\n========== 모든 테스트 완료 ==========")
