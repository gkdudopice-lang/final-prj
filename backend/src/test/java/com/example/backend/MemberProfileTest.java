package com.example.backend;

import com.example.backend.constant.Authority;
import com.example.backend.config.WebSocketAuthInterceptor;
import com.example.backend.dto.ChatMessageDto;
import com.example.backend.dto.TokenDto;
import com.example.backend.entity.Games;
import com.example.backend.entity.Member;
import com.example.backend.repository.GamesRepository;
import com.example.backend.repository.MemberRepository;
import com.example.backend.service.ChatService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.web.socket.WebSocketSession;
import tools.jackson.databind.json.JsonMapper;

import java.util.Map;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.json.JsonCompareMode.STRICT;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class MemberProfileTest {
    private static final String PROFILE = "/auth/mypage";
    private static final String PASSWORD = "TestOnly123!";

    @Autowired MockMvc mvc;
    @Autowired JsonMapper json;
    @Autowired MemberRepository members;
    @Autowired GamesRepository games;
    @Autowired ChatService chat;

    @Test
    void profileRequiresAuthentication() throws Exception {
        mvc.perform(get(PROFILE)).andExpect(status().isUnauthorized());
        mvc.perform(put(PROFILE).contentType(APPLICATION_JSON)
                        .content(json.writeValueAsBytes(Map.of("userId", "guest", "nickname", "손님"))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void signupChecksAvailabilityBeforeAndAfterRegistration() throws Exception {
        for (String path : new String[]{"/auth/exists/id/preview1", "/auth/exists/nickname/신규회원"}) {
            mvc.perform(get(path)).andExpect(status().isOk()).andExpect(content().string("false"));
        }
        signUp("preview1", "신규회원").andExpect(status().isOk());
        for (String path : new String[]{"/auth/exists/id/preview1", "/auth/exists/nickname/신규회원"}) {
            mvc.perform(get(path)).andExpect(status().isOk()).andExpect(content().string("true"));
        }
    }

    @Test
    void onlyOwnLoginIdAndNicknameAreEditable() throws Exception {
        signUp("owner", "주인공").andExpect(status().isOk());
        signUp("neighbor", "이웃집").andExpect(status().isOk());
        Member owner = member("owner");
        Member neighbor = member("neighbor");
        TokenDto tokens = login("owner");
        expectProfile(profile(tokens), owner.getId(), "owner", "주인공");
        expectProfile(update(tokens, "owner", "주인공"), owner.getId(), "owner", "주인공");

        ResultActions result = mvc.perform(put(PROFILE)
                .header(AUTHORIZATION, "Bearer " + tokens.accessToken())
                .contentType(APPLICATION_JSON)
                .content(json.writeValueAsBytes(Map.of(
                        "userId", "owner", "nickname", "새이름", "id", neighbor.getId(),
                        "pwd", "changed", "authority", "ROLE_ADMIN"))));

        expectProfile(result, owner.getId(), "owner", "새이름");
        expectProfile(profile(tokens), owner.getId(), "owner", "새이름");
        Member saved = member("owner");
        assertThat(saved.getPwd()).isEqualTo(owner.getPwd());
        assertThat(saved.getAuthority()).isEqualTo(Authority.ROLE_USER);
        assertThat(member("neighbor").getNickname()).isEqualTo("이웃집");
    }

    @Test
    void loginIdCannotBeChangedAndTokenKeepsWorking() throws Exception {
        signUp("oldlogin", "첫번째").andExpect(status().isOk());
        Long id = member("oldlogin").getId();
        TokenDto original = login("oldlogin");

        // 아이디 변경 요청은 거부되고 아무것도 바뀌지 않음
        update(original, "newlogin", "새별명").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("USER_ID_IMMUTABLE"));
        expectProfile(profile(original), id, "oldlogin", "첫번째");

        // 같은 아이디(앞뒤 공백 포함)로 닉네임만 바꾸는 건 허용
        expectProfile(update(original, " oldlogin ", "새별명"), id, "oldlogin", "새별명");

        // 토큰 주체(userId)가 그대로라 재발급·재로그인 모두 같은 회원
        TokenDto renewed = tokens("/auth/reissue", Map.of("refreshToken", original.refreshToken()));
        expectProfile(profile(renewed), id, "oldlogin", "새별명");
        expectProfile(profile(login("oldlogin")), id, "oldlogin", "새별명");
    }

    @Test
    void otherMembersValuesAreRejectedOnUpdateAndSignUpWithoutPartialChanges() throws Exception {
        signUp("reader", "독자").andExpect(status().isOk());
        signUp("writer", "작가").andExpect(status().isOk());
        TokenDto tokens = login("reader");

        update(tokens, "writer", "새독자").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("USER_ID_IMMUTABLE"));
        expectConflict(update(tokens, "reader", "작가"), "DUPLICATE_NICKNAME");
        expectConflict(signUp("writer", "새작가"), "DUPLICATE_USER_ID");
        expectConflict(signUp("another", "작가"), "DUPLICATE_NICKNAME");
        expectProfile(profile(tokens), member("reader").getId(), "reader", "독자");
    }

    @Test
    void invalidFieldsLeaveProfileIntact() throws Exception {
        signUp("tester", "테스터").andExpect(status().isOk());
        TokenDto tokens = login("tester");
        for (String userId : new String[]{"   ", "\u00a0\u00a0", "a".repeat(51)}) {
            update(tokens, userId, "정상별명").andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("USER_ID_IMMUTABLE"));
        }
        for (String nickname : new String[]{"   ", "한", "가".repeat(11)}) {
            update(tokens, "tester", nickname).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("INVALID_NICKNAME"));
        }
        expectProfile(profile(tokens), member("tester").getId(), "tester", "테스터");
    }

    @Test
    void simultaneousSavesCannotClaimTheSameNickname() throws Exception {
        signUp("racer1", "도전자1").andExpect(status().isOk());
        signUp("racer2", "도전자2").andExpect(status().isOk());
        TokenDto first = login("racer1");
        TokenDto second = login("racer2");
        CyclicBarrier start = new CyclicBarrier(2);
        try (var pool = Executors.newFixedThreadPool(2)) {
            var a = pool.submit(() -> {
                start.await(5, TimeUnit.SECONDS);
                return update(first, "racer1", "경쟁자").andReturn().getResponse();
            });
            var b = pool.submit(() -> {
                start.await(5, TimeUnit.SECONDS);
                return update(second, "racer2", "경쟁자").andReturn().getResponse();
            });
            var one = a.get(10, TimeUnit.SECONDS);
            var two = b.get(10, TimeUnit.SECONDS);
            assertThat(new int[]{one.getStatus(), two.getStatus()}).containsExactlyInAnyOrder(200, 409);
            assertThat((one.getStatus() == 409 ? one : two).getContentAsString()).contains("DUPLICATE_NICKNAME");
        }
    }

    @Test
    void roomOwnershipAndSocketIdentityFollowLoginId() throws Exception {
        // 방을 만들려면 시나리오가 하나 이상 있어야 함
        games.save(Games.builder().title("테스트").problem("문제").truth("정답").build());
        signUp("host", "방주인").andExpect(status().isOk());
        TokenDto owner = login("host");
        String bearer = "Bearer " + owner.accessToken();
        Long id = member("host").getId();
        byte[] created = mvc.perform(post("/chat/new").header(AUTHORIZATION, bearer)
                        .contentType(APPLICATION_JSON).content("{\"name\":\"test\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].roomType").value("GENERAL"))
                .andExpect(jsonPath("$[1].roomType").value("AGENT"))
                .andReturn().getResponse().getContentAsByteArray();
        String room = json.readTree(created).get(0).get("roomId").asString();
        WebSocketSession session = mock(WebSocketSession.class);
        when(session.getAttributes()).thenReturn(Map.of(WebSocketAuthInterceptor.USER_ID_ATTR, "host"));
        when(session.getId()).thenReturn("session");
        ChatMessageDto message = new ChatMessageDto();
        message.setRoomId(room);
        chat.addSessionAndHandleEnter(room, session, message);

        // 닉네임만 변경 가능, 방장·참가자·보낸 사람은 아이디 그대로
        expectProfile(update(owner, " host ", " 새방장 "), id, "host", "새방장");
        assertThat(chat.findRoomById(room).getOwnerUserId()).isEqualTo("host");
        assertThat(chat.findParticipants(room)).extracting("userId").containsExactly("host");
        chat.saveChatMessage(session, message);
        assertThat(message.getSender()).isEqualTo("host");

        // 다른 회원은 방을 종료할 수 없고, 방장은 종료 가능
        signUp("guest", "손님").andExpect(status().isOk());
        mvc.perform(delete("/chat/room/" + room).header(AUTHORIZATION, "Bearer " + login("guest").accessToken()))
                .andExpect(status().isConflict());
        mvc.perform(delete("/chat/room/" + room).header(AUTHORIZATION, bearer))
                .andExpect(status().isNoContent());
    }

    private Member member(String userId) {
        return members.findByUserId(userId).orElseThrow();
    }

    private ResultActions signUp(String userId, String nickname) throws Exception {
        return mvc.perform(post("/auth/signup").contentType(APPLICATION_JSON)
                .content(json.writeValueAsBytes(Map.of("userId", userId, "nickname", nickname, "pwd", PASSWORD))));
    }

    private TokenDto login(String userId) throws Exception {
        return tokens("/auth/login", Map.of("userId", userId, "pwd", PASSWORD));
    }

    private TokenDto tokens(String url, Map<String, String> body) throws Exception {
        byte[] response = mvc.perform(post(url).contentType(APPLICATION_JSON).content(json.writeValueAsBytes(body)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
        return json.readValue(response, TokenDto.class);
    }

    private ResultActions profile(TokenDto tokens) throws Exception {
        return mvc.perform(get(PROFILE).header(AUTHORIZATION, "Bearer " + tokens.accessToken()));
    }

    private ResultActions update(TokenDto tokens, String userId, String nickname) throws Exception {
        return mvc.perform(put(PROFILE).header(AUTHORIZATION, "Bearer " + tokens.accessToken())
                .contentType(APPLICATION_JSON)
                .content(json.writeValueAsBytes(Map.of("userId", userId, "nickname", nickname))));
    }

    private void expectProfile(ResultActions result, Long id, String userId, String nickname) throws Exception {
        String profile = json.writeValueAsString(Map.of(
                "id", id, "userId", userId, "nickname", nickname, "authority", "ROLE_USER"));
        result.andExpect(status().isOk()).andExpect(content().json(profile, STRICT));
    }

    private void expectConflict(ResultActions result, String code) throws Exception {
        result.andExpect(status().isConflict()).andExpect(jsonPath("$.code").value(code));
    }
}
