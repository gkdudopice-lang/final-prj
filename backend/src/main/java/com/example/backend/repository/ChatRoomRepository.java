package com.example.backend.repository;

import com.example.backend.dto.ChatRoomListDto;
import com.example.backend.entity.ChatRoom;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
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

    // 입장 정원 확인용: 같은 방 입장은 한 번에 한 명씩 처리되도록 방 행을 잠금
    // (트랜잭션이 끝날 때까지 다른 입장 요청은 대기 → 동시에 들어와도 정원 초과 방지)
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from ChatRoom r where r.roomId = :roomId and r.deleted = false")
    Optional<ChatRoom> findForUpdateByRoomId(String roomId);

    // 같은 게임에 속한 채팅방(일반 + AI 에이전트) 조회
    List<ChatRoom> findByGameRoomIdAndDeletedFalse(String gameRoomId);

    @Modifying
    @Query("update ChatRoom r set r.ownerUserId = :newId where r.ownerUserId = :oldId")
    void renameOwner(String oldId, String newId);
}
