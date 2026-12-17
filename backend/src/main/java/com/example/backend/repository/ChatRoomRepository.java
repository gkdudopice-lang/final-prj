package com.example.backend.repository;

import com.example.backend.dto.ChatRoomListDto;
import com.example.backend.entity.ChatRoom;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface ChatRoomRepository extends JpaRepository<ChatRoom,String> {

    // 입장 조건은 JOIN에 두어 빈 방도 인원수 0으로 반환한다.
    @Query("""
            select new com.example.backend.dto.ChatRoomListDto(
                r.roomId, r.name, r.regDate, r.ownerUserId, r.roomType, count(distinct p.userId)
            )
            from ChatRoom r
            left join ChatRoomParticipant p on p.chatRoom = r
                and p.status = 'JOINED' and p.leftAt is null
            where r.deleted = false
            group by r.roomId, r.name, r.regDate, r.ownerUserId, r.roomType
            """)
    List<ChatRoomListDto> findRoomsWithParticipantCount();

    // 특정 채팅방 조회 시 삭제 여부까지 확인
    Optional<ChatRoom> findByRoomIdAndDeletedFalse(String roomId);

    // 같은 게임에 속한 채팅방(일반 + AI 에이전트) 조회
    List<ChatRoom> findByGameRoomIdAndDeletedFalse(String gameRoomId);

    @Modifying
    @Query("update ChatRoom r set r.ownerUserId = :newId where r.ownerUserId = :oldId")
    void renameOwner(String oldId, String newId);
}
