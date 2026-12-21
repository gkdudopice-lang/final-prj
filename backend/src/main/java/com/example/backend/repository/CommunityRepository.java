package com.example.backend.repository;

import com.example.backend.entity.Community;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CommunityRepository
        extends JpaRepository<Community, Long> {

    // 전체 게시글 최신 등록 순 (ID 내림차순)
    List<Community> findAllByOrderByIdDesc();

    // 특정 회원이 작성한 게시글
    List<Community> findByMember_IdOrderByIdDesc(Long memberId);
}