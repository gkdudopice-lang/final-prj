
package com.example.backend.dto;

import com.example.backend.constant.NoticeCategory;
import com.example.backend.entity.Notice;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
public class NoticeResDto {

    private Long id;
    private String title;
    private String content;
    private NoticeCategory category;
    private boolean pinned;

    public NoticeResDto(Notice notice) {
        this.id = notice.getId();
        this.title = notice.getTitle();
        this.content = notice.getContent();
        this.category = notice.getCategory();
        this.pinned = notice.isPinned();
    }
}
