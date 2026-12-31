package com.example.backend.dto;

// 네이버 로그인 요청 (네이버는 토큰을 받을 때 state 도 필요)
public record NaverLoginReqDto(String code, String state) {
}
