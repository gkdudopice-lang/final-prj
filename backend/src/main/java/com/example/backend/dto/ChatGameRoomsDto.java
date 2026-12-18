package com.example.backend.dto;

// 한 게임에 속한 일반 채팅방과 AI 에이전트 채팅방 ID
// (예전 방처럼 AI 방이 없으면 agentRoomId 는 null)
// questionLimit / questionsUsed: AI 에이전트에게 할 수 있는 질문 수 / 지금까지 한 질문 수
public record ChatGameRoomsDto(
        String gameRoomId,
        String generalRoomId,
        String agentRoomId,
        int questionLimit,
        long questionsUsed
) {
}
