package com.example.backend.dto;

// 구글 로그인 요청 (프론트가 보낸 인가 코드)
public record GoogleLoginReqDto(String code) {
}
