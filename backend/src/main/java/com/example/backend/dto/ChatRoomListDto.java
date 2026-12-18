package com.example.backend.dto;

import com.example.backend.entity.ChatRoom;

import java.time.LocalDateTime;

// 홈 목록은 WebSocket 세션을 보관하는 채팅방 객체와 분리해 매번 DB 기준으로 조회한다.
public record ChatRoomListDto(
        String roomId,
        String name,
        LocalDateTime regDate,
        String ownerUserId,
        ChatRoom.RoomType roomType,
        long participantCount
) {
}
