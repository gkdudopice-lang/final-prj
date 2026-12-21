package com.example.backend.dto;

import com.example.backend.entity.Member;
import com.example.backend.constant.Authority;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class LoginResDto {

    private Long memberId;
    private String userId;
    private String nickname;
    private Authority authority;

    public LoginResDto(Member member) {
        this.memberId = member.getId();
        this.userId = member.getUserId();
        this.nickname = member.getNickname();
        this.authority = member.getAuthority();

    }
}