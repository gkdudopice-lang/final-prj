package com.example.backend.dto;

import com.example.backend.entity.ChatRoom;
import com.fasterxml.jackson.annotation.JsonIgnore;
import lombok.Builder;
import lombok.Getter;
import lombok.Setter;
import org.springframework.web.socket.WebSocketSession;

import java.time.LocalDateTime;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Getter
public class ChatRoomResDto {
    private final String roomId;
    private final String name;
    private final LocalDateTime regDate;
    @Setter
    private volatile String ownerUserId;
    private final ChatRoom.RoomType roomType;

    @JsonIgnore //직렬화 방지용
    // 중복 방지, 멀티 스레드 환경 보장 * 동시성 이슈 방지/ 채팅방에 여러 사용자가 동시에 입장하거나 퇴장할수 있음
    private final Set<WebSocketSession> sessions = ConcurrentHashMap.newKeySet();

    @Builder
    private ChatRoomResDto(
            String roomId,
            String name,
            LocalDateTime regDate,
            String ownerUserId,
            ChatRoom.RoomType roomType
    ) {
        this.roomId = roomId;
        this.name = name;
        this.regDate = regDate;
        this.ownerUserId = ownerUserId;
        this.roomType = roomType;
    }
    @JsonIgnore
    public boolean isSessionEmpty() {return sessions.isEmpty();}

}
