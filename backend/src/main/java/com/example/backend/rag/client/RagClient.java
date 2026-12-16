package com.example.backend.rag.client;

import com.example.backend.rag.dto.ChatIndexReqDto;
import org.springframework.beans.factory.annotation.Value;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;


@Slf4j
@Component
public class RagClient {
    private final RestClient restClient;

    public RagClient(@Value("${rag.api.url:http://localhost:8000}") String ragApiUrl) {
        this.restClient = RestClient.builder()
                .baseUrl(ragApiUrl)
                .build();
    }

    // 채팅 메시지를 FastAPI로 전송
    public void indexChat(ChatIndexReqDto request) {
        try {
            restClient.post()
                    .uri("/index/chat")
                    .body(request)
                    .retrieve()
                    .toBodilessEntity();

            log.info("RAG 채팅 메시지 색인 요청 성공. messageId={}",
                    request.message());
        } catch (RestClientException e) {
            log.error("RAG 채팅 메시지 색인 요청 실패. messageId={}",
                request.messageId(), e);
        }
    }
}
