package com.example.backend.dto;

import jakarta.validation.constraints.NotBlank;

public record GamesReqDto(
        @NotBlank(message = "제목은 필수입니다.")
        String title,

        @NotBlank(message = "문제는 필수입니다.")
        String problem,

        @NotBlank(message = "전말은 필수입니다.")
        String truth,

        String sourceFile
) {}