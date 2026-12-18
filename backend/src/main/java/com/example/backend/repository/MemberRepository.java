package com.example.backend.repository;

import com.example.backend.entity.Member;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface MemberRepository extends JpaRepository<Member, Long> {

    Optional<Member> findByUserId(String userId);

    // 여러 userId 의 회원을 한 번에 조회 (채팅방 참가자 닉네임 표시용)
    List<Member> findByUserIdIn(Collection<String> userIds);

    boolean existsByUserId(String userId);

    boolean existsByNickname(String nickname);

    boolean existsByUserIdAndIdNot(String userId, Long id);

    boolean existsByNicknameAndIdNot(String nickname, Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Member> findForUpdateById(Long id);

    @Lock(LockModeType.PESSIMISTIC_READ)
    Optional<Member> findForShareById(Long id);
}
