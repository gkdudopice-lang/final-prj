package com.example.backend.repository;

import com.example.backend.entity.Member;
import com.example.backend.entity.RefreshToken;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long> {

    Optional<RefreshToken> findByMember(Member member);
    void deleteByMember(Member member);
    void deleteByMemberUserId(String userId);
}