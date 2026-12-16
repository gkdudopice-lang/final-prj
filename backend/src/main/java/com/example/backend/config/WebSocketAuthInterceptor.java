package com.example.backend.config;

import com.example.backend.security.TokenProvider;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.server.HandshakeInterceptor;
import org.springframework.web.util.UriComponentsBuilder;

import java.util.Map;

/**
 * WebSocket 연결(핸드셰이크) 시 JWT 검증.
 * 브라우저 WebSocket은 Authorization 헤더를 보낼 수 없으므로
 * 프론트가 ws://localhost:8111/ws?token=액세스토큰 형태로 토큰을 보낸다.
 * 세션에는 변경되지 않는 회원 번호를 보관한다.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class WebSocketAuthInterceptor implements HandshakeInterceptor {

    public static final String MEMBER_ID_ATTR = "memberId";

    private final TokenProvider tokenProvider;

    @Override
    public boolean beforeHandshake(ServerHttpRequest request,
                                   ServerHttpResponse response,
                                   WebSocketHandler wsHandler,
                                   Map<String, Object> attributes) {

        String token = UriComponentsBuilder.fromUri(request.getURI())
                .build()
                .getQueryParams()
                .getFirst("token");

        if (token == null || !tokenProvider.validate(token, TokenProvider.ACCESS)) {
            log.warn("WebSocket 연결 거부: 토큰 없음 또는 유효하지 않음");
            response.setStatusCode(HttpStatus.UNAUTHORIZED);
            return false;
        }

        attributes.put(MEMBER_ID_ATTR, tokenProvider.getMemberId(token));
        return true;
    }

    @Override
    public void afterHandshake(ServerHttpRequest request,
                               ServerHttpResponse response,
                               WebSocketHandler wsHandler,
                               Exception exception) {
    }
}
