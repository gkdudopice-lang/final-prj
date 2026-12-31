package com.example.backend.rag.dto;

import java.util.List;

public record AgentChatResDto(
        String status,
        String roomId,
        String answer,
        String questionType,
        boolean consumeQuestion,
        boolean isCorrect,
        List<String> usedHints
) {
}