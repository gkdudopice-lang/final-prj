package com.example.backend.rag.dto;

public record AgentChatResDto(
        String status,
        String roomId,
        String answer
) {
}
