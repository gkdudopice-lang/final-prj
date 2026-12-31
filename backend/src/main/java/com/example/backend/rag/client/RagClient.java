
package com.example.backend.rag.client;

import com.example.backend.rag.dto.AgentChatReqDto;
import com.example.backend.rag.dto.AgentChatResDto;
import com.example.backend.rag.dto.ChatIndexReqDto;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

@Slf4j
@Component
public class RagClient {

    private final HttpClient httpClient;
    private final JsonMapper jsonMapper;
    private final String ragApiUrl;

    public RagClient(
            @Value("${rag.api.url:http://localhost:8000}") String ragApiUrl,
            JsonMapper jsonMapper
    ) {
        this.ragApiUrl = ragApiUrl.replaceAll("/+$", "");
        this.jsonMapper = jsonMapper;

        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(5))
                .version(HttpClient.Version.HTTP_1_1)
                .build();
    }

    public void indexChat(ChatIndexReqDto request) {
        try {
            String jsonBody = jsonMapper.writeValueAsString(request);

            HttpRequest httpRequest = HttpRequest.newBuilder()
                    .uri(URI.create(ragApiUrl + "/index/chat"))
                    .timeout(Duration.ofSeconds(10))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(
                            jsonBody, StandardCharsets.UTF_8
                    ))
                    .build();

            log.info("FastAPI 전송 JSON: {}", jsonBody);

            HttpResponse<String> response = httpClient.send(
                    httpRequest,
                    HttpResponse.BodyHandlers.ofString()
            );

            log.info(
                    "FastAPI 응답: status={}, body={}",
                    response.statusCode(),
                    response.body()
            );

            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.error(
                        "RAG 색인 실패. messageId={}, status={}",
                        request.messageId(),
                        response.statusCode()
                );
                return;
            }

            log.info(
                    "RAG 채팅 메시지 색인 요청 성공. messageId={}",
                    request.messageId()
            );

        } catch (Exception e) {
            log.error(
                    "RAG 채팅 메시지 색인 요청 실패. messageId={}",
                    request.messageId(), e
            );

            if (e instanceof InterruptedException) {
                Thread.currentThread().interrupt();
            }
        }
    }

    // OpenAI Agent에게 질문하고 답변 받기

    public AgentChatResDto askAgent(
            String roomId,
            Long gameId,
            String message,
            String problem,
            String truth
    ) {
        try {
            String jsonBody = jsonMapper.writeValueAsString(
                    new AgentChatReqDto(roomId,gameId, message, problem, truth)
            );

            HttpRequest httpRequest = HttpRequest.newBuilder()
                    .uri(URI.create(ragApiUrl + "/agent/chat"))
                    .timeout(Duration.ofSeconds(60))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(
                            jsonBody, StandardCharsets.UTF_8
                    ))
                    .build();

            log.info("AI Agent 질문 전송. roomId={}", roomId);

            HttpResponse<String> response = httpClient.send(
                    httpRequest,
                    HttpResponse.BodyHandlers.ofString()
            );

            if (response.statusCode() < 200 ||
                    response.statusCode() >= 300) {

                log.error(
                        "AI Agent 요청 실패. status={}, body={}",
                        response.statusCode(),
                        response.body()
                );

                throw new IllegalStateException(
                        "AI Agent HTTP 오류: " + response.statusCode()
                );
            }

            AgentChatResDto result = jsonMapper.readValue(
                    response.body(),
                    AgentChatResDto.class
            );

            log.info("AI Agent 응답 수신. roomId={}", roomId);

            return result;

        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("AI Agent 요청 중단", e);

        } catch (Exception e) {
            log.error("AI Agent 호출 실패. roomId={}", roomId, e);
            throw new IllegalStateException("AI Agent 호출 실패", e);
        }
    }

    // PDF 시나리오를 FastAPI로 업로드
    public String uploadScenario(byte[] pdfBytes, String fileName, Long gameId) {
        try {
            HttpRequest httpRequest = HttpRequest.newBuilder()
                    .uri(URI.create(ragApiUrl + "/api/scenario/upload"))
                    .timeout(Duration.ofSeconds(180))
                    .header("Content-Type", "application/pdf")
                    .header("X-Filename", java.net.URLEncoder.encode(
                            fileName, StandardCharsets.UTF_8
                    ))
                    .header("X-Game-Id", String.valueOf(gameId))
                    .POST(HttpRequest.BodyPublishers.ofByteArray(pdfBytes))
                    .build();

            HttpResponse<String> response = httpClient.send(
                    httpRequest,
                    HttpResponse.BodyHandlers.ofString()
            );

            if (response.statusCode() < 200 ||
                    response.statusCode() >= 300) {

                log.error(
                        "시나리오 업로드 실패. status={}, body={}",
                        response.statusCode(),
                        response.body()
                );

                throw new IllegalStateException(
                        "시나리오 업로드 HTTP 오류: " + response.statusCode()
                );
            }

            log.info("시나리오 업로드 성공. fileName={}", fileName);

            return response.body();

        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("시나리오 업로드 중단", e);

        } catch (Exception e) {
            log.error("시나리오 업로드 요청 실패. fileName={}", fileName, e);
            throw new IllegalStateException("시나리오 업로드 실패", e);
        }
    }
}