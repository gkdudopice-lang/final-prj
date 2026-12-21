package com.example.backend.controller;

import com.example.backend.dto.CommunityReqDto;
import com.example.backend.dto.CommunityResDto;
import com.example.backend.service.CommunityService;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/community")
@RequiredArgsConstructor
public class CommunityController {

    private final CommunityService communityService;

    // 전체 게시글 조회
    @GetMapping
    public ResponseEntity<List<CommunityResDto>> findAll() {
        return ResponseEntity.ok(communityService.findAll());
    }

    // 게시글 상세 조회
    @GetMapping("/{id}")
    public ResponseEntity<CommunityResDto> findById(
            @PathVariable Long id) {
        return ResponseEntity.ok(communityService.findById(id));
    }

    // 게시글 등록
    @PostMapping
    public ResponseEntity<Long> create(
            @RequestBody CommunityReqDto dto) {
        return ResponseEntity.ok(communityService.create(dto));
    }

    // 게시글 수정
    @PutMapping("/{id}")
    public ResponseEntity<Void> update(
            @PathVariable Long id,
            @RequestBody CommunityReqDto dto) {
        communityService.update(id, dto);
        return ResponseEntity.ok().build();
    }

    // 게시글 삭제
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @PathVariable Long id) {
        communityService.delete(id);
        return ResponseEntity.noContent().build();
    }
}