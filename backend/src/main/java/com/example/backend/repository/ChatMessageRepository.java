
package com.example.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.example.backend.entity.ChatMessage;

import java.util.List;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {

    List<ChatMessage> findByChatRoom_RoomIdOrderBySentATAsc(String roomId);

    // 채팅방에 속한 메시지 전체 삭제
    void deleteByChatRoom_RoomId(String roomId);
}

