
package com.example.backend.service;

import com.example.backend.dto.NoticeReqDto;
import com.example.backend.dto.NoticeResDto;
import com.example.backend.entity.Notice;
import com.example.backend.repository.NoticeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class NoticeService {

    private final NoticeRepository noticeRepository;

    // 공지 전체 목록
    public List<NoticeResDto> getNoticeList() {
        return noticeRepository.findAllByOrderByPinnedDescIdDesc()
                .stream()
                .map(NoticeResDto::new)
                .toList();
    }

    // 공지 상세 조회
    public NoticeResDto getNotice(Long id) {
        return new NoticeResDto(findNotice(id));
    }

    // 공지 등록
    @Transactional
    public Long createNotice(NoticeReqDto dto) {

        Notice notice = Notice.builder()
                .title(dto.getTitle())
                .content(dto.getContent())
                .category(dto.getCategory())
                .pinned(dto.isPinned())
                .build();

        return noticeRepository.save(notice).getId();
    }

    // 공지 수정
    @Transactional
    public void updateNotice(Long id, NoticeReqDto dto) {

        Notice notice = findNotice(id);

        notice.update(
                dto.getTitle(),
                dto.getContent(),
                dto.getCategory(),
                dto.isPinned()
        );
    }

    // 공지 삭제
    @Transactional
    public void deleteNotice(Long id) {
        noticeRepository.delete(findNotice(id));
    }

    private Notice findNotice(Long id) {
        return noticeRepository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException("공지사항을 찾을 수 없습니다.")
                );
    }
}
