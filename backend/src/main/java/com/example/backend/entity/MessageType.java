package com.example.backend.entity;

public enum MessageType {
    ENTER,
    TALK,
    CLOSE,
    ROOM_CLOSED,
    ERROR       // 보낸 사람에게만 보내는 거부 안내 (예: 방장만 입력 가능)

}
