package com.example.backend.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import com.example.backend.constant.Authority;

@Getter
@Setter
@NoArgsConstructor
public class MemberResDto {
    private Long id;
    private String userId;
    private String nickname;
    private Authority authority;
}