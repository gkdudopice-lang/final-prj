
package com.example.backend.rag.dto;

import java.time.LocalDateTime;

public record ChatIndexReqDto(
        Long messageId,
        String roomId,
        String sender,
        String message,
        LocalDateTime sentAt
) {}
