
package com.example.backend.dto;

import java.time.LocalDateTime;

public record ChatParticipantResDto(
        String userId,
        LocalDateTime joinedAt,
        String status
) {
}
