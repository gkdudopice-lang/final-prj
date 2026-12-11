package com.example.backend.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class SignUpReqDto {

    private String userId;
    private String pwd;
    private String nickname;
}