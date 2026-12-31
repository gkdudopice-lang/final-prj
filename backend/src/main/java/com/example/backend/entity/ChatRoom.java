
package com.example.backend.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "chat_room")
@Setter
@Getter
@NoArgsConstructor
public class ChatRoom {

    @Id
    @Column(name = "room_id", length = 36)
    private String roomId;

    // 현재 게임방에서 사용하는 시나리오 ID (games.id)
    @Column(name = "game_id")
    private Long gameId;

    // 같은 게임에 속한 채팅방을 연결하는 ID
    @Column(name = "game_room_id", nullable = false, length = 36)
    private String gameRoomId;

    @Column(nullable = false)
    private String name;

    @Column(name = "reg_data", nullable = false)
    private LocalDateTime regDate;

    // 방장 userId
    @Column(name = "owner_user_id")
    private String ownerUserId;

    // 방 삭제 여부
    @Column(name = "deleted", nullable = false)
    private boolean deleted = false;

    // 정답을 맞혀 게임이 종료되었는지 여부
    @Column(name = "game_ended", nullable = false)
    private boolean gameEnded = false;

    // 게임 종료 시각
    @Column(name = "ended_at")
    private LocalDateTime endedAt;

    // 채팅방 유형
    @Enumerated(EnumType.STRING)
    @Column(name = "room_type", nullable = false)
    private RoomType roomType;

    public enum RoomType {
        GENERAL,
        AGENT
    }

    // 기존 방식: 기본 GENERAL 채팅방 생성
    public ChatRoom(String roomId, String name, String ownerUserId) {
        this(roomId, name, ownerUserId, RoomType.GENERAL, roomId);
    }

    // 채팅방 유형과 소속 게임방 ID를 지정하는 생성자
    public ChatRoom(
            String roomId,
            String name,
            String ownerUserId,
            RoomType roomType,
            String gameRoomId
    ) {
        this.roomId = roomId;
        this.name = name;
        this.ownerUserId = ownerUserId;
        this.regDate = LocalDateTime.now();
        this.deleted = false;
        this.gameEnded = false;
        this.endedAt = null;
        this.roomType = roomType;
        this.gameRoomId = gameRoomId;
    }
}
