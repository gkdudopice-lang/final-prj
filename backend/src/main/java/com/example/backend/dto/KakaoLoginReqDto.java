package com.example.backend.dto;

// 카카오 로그인 요청 (프론트가 보낸 인가 코드)
public record KakaoLoginReqDto(String code) {
}
