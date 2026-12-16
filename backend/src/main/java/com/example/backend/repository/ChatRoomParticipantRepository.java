
package com.example.backend.repository;

import com.example.backend.entity.ChatRoomParticipant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface ChatRoomParticipantRepository
        extends JpaRepository<ChatRoomParticipant, Long> {

    Optional<ChatRoomParticipant> findByChatRoom_RoomIdAndUserId(
            String roomId,
            String userId
    );

    List<ChatRoomParticipant> findByChatRoom_RoomIdAndStatus(
            String roomId,
            String status
    );
    List<ChatRoomParticipant> findByChatRoom_RoomId(String roomId);

    void deleteByChatRoom_RoomId(String roomId);

    @Modifying
    @Query("update ChatRoomParticipant p set p.userId = :newId where p.userId = :oldId")
    void renameParticipant(String oldId, String newId);
}
