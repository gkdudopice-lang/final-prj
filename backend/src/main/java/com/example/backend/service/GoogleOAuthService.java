package com.example.backend.service;

import com.example.backend.dto.GoogleUserInfo;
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

// 구글 서버와 통신하는 부분만 담당
@Slf4j
@Service
public class GoogleOAuthService {

    private static final String TOKEN_URL = "https://oauth2.googleapis.com/token";
    private static final String USER_URL = "https://www.googleapis.com/oauth2/v2/userinfo";
    private static final ParameterizedTypeReference<Map<String, Object>> MAP_TYPE =
            new ParameterizedTypeReference<>() {};

    private final RestClient restClient = RestClient.create();
    private final String clientId;
    private final String clientSecret;
    private final String redirectUri;

    public GoogleOAuthService(
            @Value("${google.client-id}") String clientId,
            @Value("${google.client-secret}") String clientSecret,
            @Value("${google.redirect-uri}") String redirectUri) {
        this.clientId = clientId;
        this.clientSecret = clientSecret;
        this.redirectUri = redirectUri;
    }

    // ① 인가 코드 → 구글 Access Token
    public String getAccessToken(String code) {
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "authorization_code");
        form.add("client_id", clientId);
        form.add("client_secret", clientSecret);   // 백엔드에서만 사용 (브라우저 노출 금지)
        form.add("code", code);
        form.add("redirect_uri", redirectUri);     // 인가 코드 요청 때와 같은 값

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
            log.warn("구글 토큰 요청 실패: {}", e.getMessage());
            throw loginFailed();
        }
    }

    // ② 구글 Access Token → 사용자 정보
    public GoogleUserInfo getUserInfo(String googleAccessToken) {
        try {
            Map<String, Object> res = restClient.get()
                    .uri(USER_URL)
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + googleAccessToken)
                    .retrieve()
                    .body(MAP_TYPE);

            if (res == null || res.get("id") == null) {
                throw loginFailed();
            }
            return new GoogleUserInfo(String.valueOf(res.get("id")), (String) res.get("name"));
        } catch (RestClientException e) {
            log.warn("구글 사용자 정보 요청 실패: {}", e.getMessage());
            throw loginFailed();
        }
    }

    private CustomException loginFailed() {
        return new CustomException(HttpStatus.UNAUTHORIZED, "GOOGLE_LOGIN_FAILED", "구글 로그인에 실패했습니다.");
    }
}
