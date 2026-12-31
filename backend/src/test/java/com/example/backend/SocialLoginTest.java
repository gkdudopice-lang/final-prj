package com.example.backend;

import com.example.backend.config.WebSocketAuthInterceptor;
import com.example.backend.constant.Provider;
import com.example.backend.dto.*;
import com.example.backend.entity.Games;
import com.example.backend.entity.Member;
import com.example.backend.repository.GamesRepository;
import com.example.backend.repository.MemberRepository;
import com.example.backend.security.TokenProvider;
import com.example.backend.service.ChatService;
import com.example.backend.service.GoogleOAuthService;
import com.example.backend.service.KakaoOAuthService;
import com.example.backend.service.NaverOAuthService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.web.socket.WebSocketSession;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

// 소셜 서버만 가짜로 바꾸고, 가입·JWT·방장 확인은 실제 코드로 검사한다.
@SpringBootTest
@AutoConfigureMockMvc
class SocialLoginTest {

    @Autowired MockMvc mvc;
    @Autowired JsonMapper json;
    @Autowired MemberRepository members;
    @Autowired GamesRepository games;
    @Autowired ChatService chat;
    @Autowired TokenProvider tokenProvider;
    @MockitoBean KakaoOAuthService kakao;
    @MockitoBean NaverOAuthService naver;
    @MockitoBean GoogleOAuthService google;

    @Test
    void firstLoginJoinsAndNextLoginFindsTheSameMember() throws Exception {
        // 네이버 회원 번호는 최대 64자
        String naverId = "N".repeat(64);
        TokenDto first = naverLogin(naverId, "네이버하영");
        Member joined = members.findByProviderAndProviderId(Provider.NAVER, naverId).orElseThrow();
        assertThat(joined.getUserId()).matches("naver_[0-9a-f]{12}");
        assertThat(joined.getNickname()).isEqualTo("네이버하영");
        assertThat(tokenProvider.getUserId(first.accessToken())).isEqualTo(joined.getUserId());

        // 네이버에서 이름을 바꿔도 같은 회원, 같은 아이디
        TokenDto second = naverLogin(naverId, "바뀐이름");
        assertThat(tokenProvider.getUserId(second.accessToken())).isEqualTo(joined.getUserId());

        TokenDto kakaoToken = kakaoLogin("same-number", "카카오하영");
        TokenDto googleToken = googleLogin("same-number", "구글하영");
        assertThat(tokenProvider.getUserId(kakaoToken.accessToken())).startsWith("kakao_");
        assertThat(tokenProvider.getUserId(googleToken.accessToken())).startsWith("google_");
    }

    @Test
    void nicknameIsFittedToOurRule() throws Exception {
        assertThat(kakaoNickname("n1", "겹치는이름")).isEqualTo("겹치는이름");
        assertThat(kakaoNickname("n2", "겹치는이름")).isEqualTo("겹치는이름2");
        assertThat(kakaoNickname("n3", "겹치는이름")).isEqualTo("겹치는이름3");
        assertThat(kakaoNickname("n4", "가나다라마바사아자차카타")).isEqualTo("가나다라마바사아자차");
        assertThat(kakaoNickname("n5", "가나다라마바사아자차카타")).isEqualTo("가나다라마바사아자2");
        assertThat(kakaoNickname("n6", null)).isEqualTo("카카오회원");
        assertThat(kakaoNickname("n7", "김")).isEqualTo("카카오회원2");
        assertThat(kakaoNickname("n8", "일이삼사오육칠팔구\uD83D\uDE00")).isEqualTo("일이삼사오육칠팔구");
    }

    @Test
    void socialMemberOwnsBothRooms() throws Exception {
        // 방을 만들려면 시나리오가 하나 이상 있어야 함
        games.save(Games.builder().title("테스트").problem("문제").truth("정답").build());
        TokenDto owner = kakaoLogin("room-owner", "소셜방장");
        TokenDto other = googleLogin("room-guest", "소셜손님");
        String ownerId = tokenProvider.getUserId(owner.accessToken());

        byte[] created = mvc.perform(post("/chat/new").header(AUTHORIZATION, bearer(owner))
                        .contentType(APPLICATION_JSON).content("{\"name\":\"social\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].roomType").value("GENERAL"))
                .andExpect(jsonPath("$[1].roomType").value("AGENT"))
                .andReturn().getResponse().getContentAsByteArray();
        JsonNode rooms = json.readTree(created);
        String general = rooms.get(0).get("roomId").asString();
        String agent = rooms.get(1).get("roomId").asString();
        assertThat(chat.findRoomById(general).getOwnerUserId()).isEqualTo(ownerId);
        assertThat(chat.findRoomById(agent).getOwnerUserId()).isEqualTo(ownerId);

        // AI 방은 방장만 입력 가능, 일반 방은 모두 가능
        assertThat(chat.talkDeniedReason(socket(owner), agent)).isNull();
        assertThat(chat.talkDeniedReason(socket(other), agent)).isEqualTo("방장만 입력할 수 있습니다.");
        assertThat(chat.talkDeniedReason(socket(other), general)).isNull();

        // 토큰을 재발급받거나 다시 로그인해도 방장 그대로
        TokenDto renewed = tokens(send("/auth/reissue", Map.of("refreshToken", owner.refreshToken())));
        assertThat(chat.talkDeniedReason(socket(renewed), agent)).isNull();
        TokenDto again = kakaoLogin("room-owner", "소셜방장");
        assertThat(chat.talkDeniedReason(socket(again), agent)).isNull();

        // 방 종료도 방장만 가능
        mvc.perform(delete("/chat/room/" + general).header(AUTHORIZATION, bearer(other)))
                .andExpect(status().isConflict());
        mvc.perform(delete("/chat/room/" + general).header(AUTHORIZATION, bearer(again)))
                .andExpect(status().isNoContent());
    }

    @Test
    void socialMemberCannotUsePasswordLogin() throws Exception {
        String userId = tokenProvider.getUserId(kakaoLogin("no-password", "비번없음").accessToken());
        send("/auth/login", Map.of("userId", userId, "pwd", "TestOnly123!"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("LOGIN_FAILED"));
    }

    private String kakaoNickname(String id, String name) throws Exception {
        kakaoLogin(id, name);
        return members.findByProviderAndProviderId(Provider.KAKAO, id).orElseThrow().getNickname();
    }

    private TokenDto kakaoLogin(String id, String name) throws Exception {
        when(kakao.getAccessToken("code")).thenReturn("social-token");
        when(kakao.getUserInfo("social-token")).thenReturn(new KakaoUserInfo(id, name));
        return tokens(send("/auth/kakao", Map.of("code", "code")));
    }

    private TokenDto naverLogin(String id, String name) throws Exception {
        when(naver.getAccessToken("code", "state")).thenReturn("social-token");
        when(naver.getUserInfo("social-token")).thenReturn(new NaverUserInfo(id, name));
        return tokens(send("/auth/naver", Map.of("code", "code", "state", "state")));
    }

    private TokenDto googleLogin(String id, String name) throws Exception {
        when(google.getAccessToken("code")).thenReturn("social-token");
        when(google.getUserInfo("social-token")).thenReturn(new GoogleUserInfo(id, name));
        return tokens(send("/auth/google", Map.of("code", "code")));
    }

    // WebSocketAuthInterceptor 처럼 토큰에서 꺼낸 아이디를 세션에 넣음
    private WebSocketSession socket(TokenDto token) {
        assertThat(tokenProvider.validate(token.accessToken(), TokenProvider.ACCESS)).isTrue();
        WebSocketSession session = mock(WebSocketSession.class);
        when(session.getAttributes()).thenReturn(Map.of(
                WebSocketAuthInterceptor.USER_ID_ATTR, tokenProvider.getUserId(token.accessToken())));
        return session;
    }

    private String bearer(TokenDto token) {
        return "Bearer " + token.accessToken();
    }

    private ResultActions send(String url, Map<String, String> body) throws Exception {
        return mvc.perform(post(url).contentType(APPLICATION_JSON).content(json.writeValueAsBytes(body)));
    }

    private TokenDto tokens(ResultActions result) throws Exception {
        return json.readValue(result.andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray(), TokenDto.class);
    }
}
