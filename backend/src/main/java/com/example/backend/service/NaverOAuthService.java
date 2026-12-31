package com.example.backend.service;

import com.example.backend.dto.NaverUserInfo;
import com.example.backend.exception.CustomException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.Map;

// 네이버 서버와 통신하는 부분만 담당
@Slf4j
@Service
public class NaverOAuthService {

    private static final String TOKEN_URL = "https://nid.naver.com/oauth2.0/token";
    private static final String USER_URL = "https://openapi.naver.com/v1/nid/me";
    private static final ParameterizedTypeReference<Map<String, Object>> MAP_TYPE =
            new ParameterizedTypeReference<>() {};

    private final RestClient restClient = RestClient.create();
    private final String clientId;
    private final String clientSecret;

    public NaverOAuthService(
            @Value("${naver.client-id}") String clientId,
            @Value("${naver.client-secret}") String clientSecret) {
        this.clientId = clientId;
        this.clientSecret = clientSecret;
    }

    // ① 인가 코드 → 네이버 Access Token
    public String getAccessToken(String code, String state) {
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "authorization_code");
        form.add("client_id", clientId);
        form.add("client_secret", clientSecret);   // 백엔드에서만 사용 (브라우저 노출 금지)
        form.add("code", code);
        form.add("state", state);

        try {
            Map<String, Object> res = restClient.post()
                    .uri(TOKEN_URL)
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)   // JSON 아님!
                    .body(form)
                    .retrieve()
                    .body(MAP_TYPE);

            if (res == null || res.get("access_token") == null) {
                throw loginFailed();
            }
            return (String) res.get("access_token");
        } catch (RestClientException e) {
            log.warn("네이버 토큰 요청 실패: {}", e.getMessage());
            throw loginFailed();
        }
    }

    // ② 네이버 Access Token → 사용자 정보
    @SuppressWarnings("unchecked")
    public NaverUserInfo getUserInfo(String naverAccessToken) {
        try {
            Map<String, Object> res = restClient.get()
                    .uri(USER_URL)
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + naverAccessToken)
                    .retrieve()
                    .body(MAP_TYPE);

            // 네이버는 회원 정보를 response 안에 담아서 줌
            Map<String, Object> user = res == null ? null : (Map<String, Object>) res.get("response");
            if (user == null || user.get("id") == null) {
                throw loginFailed();
            }
            return new NaverUserInfo(String.valueOf(user.get("id")), (String) user.get("nickname"));
        } catch (RestClientException e) {
            log.warn("네이버 사용자 정보 요청 실패: {}", e.getMessage());
            throw loginFailed();
        }
    }

    private CustomException loginFailed() {
        return new CustomException(HttpStatus.UNAUTHORIZED, "NAVER_LOGIN_FAILED", "네이버 로그인에 실패했습니다.");
    }
}
