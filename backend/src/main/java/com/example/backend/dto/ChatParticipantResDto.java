
package com.example.backend.dto;

import java.time.LocalDateTime;

public record ChatParticipantResDto(
        String userId,
        String nickname,
        LocalDateTime joinedAt,
        String status
) {
}
