
package com.example.backend.dto;

import com.example.backend.constant.NoticeCategory;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class NoticeReqDto {

    private String title;
    private String content;
    private NoticeCategory category;
    private boolean pinned;
}
