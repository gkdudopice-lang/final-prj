package com.example.backend.service;

import com.example.backend.dto.CommunityReqDto;
import com.example.backend.dto.CommunityResDto;
import com.example.backend.entity.Community;
import com.example.backend.entity.Member;
import com.example.backend.repository.CommunityRepository;
import com.example.backend.repository.MemberRepository;
import com.example.backend.security.SecurityUtil;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class CommunityService {

    private final CommunityRepository communityRepository;
    private final MemberRepository memberRepository;

    // 게시글 등록
    public Long create(CommunityReqDto dto) {

        String userId = SecurityUtil.currentUserId();

        Member member = memberRepository.findByUserId(userId)
                .orElseThrow(() -> new IllegalArgumentException("회원을 찾을 수 없습니다."));

        Community community = Community.builder()
                .member(member)
                .title(dto.getTitle())
                .content(dto.getContent())
                .build();

        return communityRepository.save(community).getId();
    }

    // 전체 게시글 조회
    @Transactional(readOnly = true)
    public List<CommunityResDto> findAll() {

        return communityRepository.findAllByOrderByIdDesc()
                .stream()
                .map(CommunityResDto::new)
                .toList();
    }

    // 게시글 상세 조회
    @Transactional(readOnly = true)
    public CommunityResDto findById(Long id) {

        Community community = communityRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("게시글을 찾을 수 없습니다."));

        return new CommunityResDto(community);
    }

    // 게시글 수정
    public void update(Long id, CommunityReqDto dto) {

        String userId = SecurityUtil.currentUserId();

        Community community = communityRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("게시글을 찾을 수 없습니다."));

        checkWriter(community, userId);

        community.update(dto.getTitle(), dto.getContent());
    }

    // 게시글 삭제
    public void delete(Long id) {

        String userId = SecurityUtil.currentUserId();

        Community community = communityRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("게시글을 찾을 수 없습니다."));

        checkWriter(community, userId);

        communityRepository.delete(community);
    }

    // 작성자 확인
    private void checkWriter(Community community, String userId) {

        if (!community.getMember().getUserId().equals(userId)) {
            throw new IllegalArgumentException("게시글 작성자만 수정하거나 삭제할 수 있습니다.");
        }
    }
}