package com.example.backend.dto;

// record 는 불변 객체를 만드는 문법

public record TokenDto(
        String grantType,
        String accessToken,
        long accessTokenExpiresIn,
        String refreshToken,
        long refreshTokenExpiresIn
) { }