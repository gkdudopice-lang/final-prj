package com.example.backend.dto;

import com.example.backend.entity.Community;
import lombok.Getter;

@Getter
public class CommunityResDto {

    private Long id;
    private Long memberId;
    private String nickname;
    private String title;
    private String content;

    public CommunityResDto(Community community) {
        this.id = community.getId();
        this.memberId = community.getMember().getId();
        this.nickname = community.getMember().getNickname();
        this.title = community.getTitle();
        this.content = community.getContent();
    }
}