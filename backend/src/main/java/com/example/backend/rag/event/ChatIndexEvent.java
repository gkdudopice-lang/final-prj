package com.example.backend.rag.event;

import com.example.backend.rag.dto.ChatIndexReqDto;

public record ChatIndexEvent(
        ChatIndexReqDto request
) {}