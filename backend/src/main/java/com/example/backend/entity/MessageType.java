package com.example.backend.entity;

public enum MessageType {
    ENTER,
    TALK,
    CLOSE,
    ROOM_CLOSED,
    GAME_ENDED, // 정답 공개 및 게임 종료 이벤트
    ERROR,      // 보낸 사람에게만 보내는 거부 안내 (예: 방장만 입력 가능)
    ROOM_FULL   // 정원(최대 인원)이 차서 입장 거부

}
