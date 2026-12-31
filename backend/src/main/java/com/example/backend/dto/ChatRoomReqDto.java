package com.example.backend.dto;

// 채팅방 생성 요청 DTO
public record ChatRoomReqDto(
        String name,
        Long gameId
) {
}