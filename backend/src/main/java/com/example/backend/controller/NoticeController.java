
package com.example.backend.controller;

import com.example.backend.dto.NoticeReqDto;
import com.example.backend.dto.NoticeResDto;
import com.example.backend.service.NoticeService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/notices")
public class NoticeController {

    private final NoticeService noticeService;

    // 공지 목록
    @GetMapping
    public ResponseEntity<List<NoticeResDto>> getNoticeList() {
        return ResponseEntity.ok(noticeService.getNoticeList());
    }

    // 공지 상세
    @GetMapping("/{id}")
    public ResponseEntity<NoticeResDto> getNotice(
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(noticeService.getNotice(id));
    }

    // 공지 등록
    @PostMapping
    public ResponseEntity<Long> createNotice(
            @RequestBody NoticeReqDto dto
    ) {
        return ResponseEntity.ok(noticeService.createNotice(dto));
    }

    // 공지 수정
    @PutMapping("/{id}")
    public ResponseEntity<Void> updateNotice(
            @PathVariable Long id,
            @RequestBody NoticeReqDto dto
    ) {
        noticeService.updateNotice(id, dto);
        return ResponseEntity.ok().build();
    }

    // 공지 삭제
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteNotice(
            @PathVariable Long id
    ) {
        noticeService.deleteNotice(id);
        return ResponseEntity.noContent().build();
    }
}
