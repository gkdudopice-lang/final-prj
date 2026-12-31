package com.example.backend.rag.dto;

public record AgentChatReqDto(
        String roomId,
        Long gameId,
        String message,
        String problem,
        String truth
) {
}