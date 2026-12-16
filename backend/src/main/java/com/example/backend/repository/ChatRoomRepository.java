package com.example.backend.repository;

import com.example.backend.entity.ChatRoom;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface ChatRoomRepository extends JpaRepository<ChatRoom,String> {

    // 삭제 되지 않은 채팅방 목록만 조회
    List<ChatRoom> findAllByDeletedFalse();

    // 특정 채팅방 조회 시 삭제 여부까지 확인
    Optional<ChatRoom> findByRoomIdAndDeletedFalse(String roomId);

    @Modifying
    @Query("update ChatRoom r set r.ownerUserId = :newId where r.ownerUserId = :oldId")
    void renameOwner(String oldId, String newId);
}
