
package com.example.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.example.backend.entity.ChatMessage;

import java.util.Collection;
import java.util.List;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {

    List<ChatMessage> findByChatRoom_RoomIdOrderBySentATAsc(String roomId);

    // 채팅방 메시지 중 특정 보낸 사람(AI 답변·시스템)을 뺀 개수 → AI 방의 질문 수
    long countByChatRoom_RoomIdAndSenderNotIn(String roomId, Collection<String> senders);

    // 채팅방에 속한 메시지 전체 삭제
    void deleteByChatRoom_RoomId(String roomId);
    // GAME, GUESS 질문만 횟수에 포함
    long countByChatRoom_RoomIdAndConsumeQuestionTrue(String roomId);
}

