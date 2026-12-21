package com.example.backend;

import com.example.backend.config.WebSocketAuthInterceptor;
import com.example.backend.constant.Authority;
import com.example.backend.dto.ChatMessageDto;
import com.example.backend.entity.ChatRoom;
import com.example.backend.entity.Member;
import com.example.backend.entity.MessageType;
import com.example.backend.repository.ChatRoomRepository;
import com.example.backend.repository.MemberRepository;
import com.example.backend.security.TokenProvider;
import com.example.backend.service.ChatService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.socket.WebSocketSession;

import java.util.Map;

import static org.hamcrest.Matchers.contains;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class RoomOccupancyTest {
    private static final String ROOM = "occupancy-room";

    @Autowired MockMvc mvc;
    @Autowired ChatService chat;
    @Autowired ChatRoomRepository rooms;
    @Autowired MemberRepository members;
    @Autowired TokenProvider tokens;
    private String authorization;

    @Test
    void roomListRequiresLogin() throws Exception {
        mvc.perform(get("/chat/list")).andExpect(status().isUnauthorized());
    }

    @Test
    @Transactional
    void roomListCountsPresentMembersOnceAcrossTabsAndReentry() throws Exception {
        Member host = member("occupant1");
        authorization = "Bearer " + tokens.createToken(host.getUserId(), host.getAuthority()).accessToken();
        Member guest = member("occupant2");
        rooms.save(new ChatRoom(ROOM, "진행 중", host.getUserId()));
        rooms.save(new ChatRoom("occupancy-empty", "진행 중", host.getUserId(), ChatRoom.RoomType.AGENT, ROOM));
        ChatRoom deleted = new ChatRoom("occupancy-deleted", "종료", host.getUserId());
        deleted.setDeleted(true);
        rooms.saveAndFlush(deleted);

        expectCount(0);
        WebSocketSession first = enter(host, "first");
        expectCount(1);
        WebSocketSession second = enter(host, "second");
        expectCount(1);
        WebSocketSession visitor = enter(guest, "visitor");
        expectCount(2);
        leave(first);
        expectCount(2);
        leave(second);
        expectCount(1);
        WebSocketSession reentry = enter(host, "reentry");
        expectCount(2);
        leave(visitor);
        leave(reentry);
        expectCount(0);
    }

    private Member member(String name) {
        return members.save(Member.builder().userId(name).nickname(name)
                .pwd("unused").authority(Authority.ROLE_USER).build());
    }

    private WebSocketSession enter(Member member, String id) {
        WebSocketSession session = mock(WebSocketSession.class);
        when(session.getId()).thenReturn(id);
        when(session.isOpen()).thenReturn(true);
        when(session.getAttributes()).thenReturn(Map.of(WebSocketAuthInterceptor.USER_ID_ATTR, member.getUserId()));
        chat.addSessionAndHandleEnter(ROOM, session, message(MessageType.ENTER));
        return session;
    }

    private void leave(WebSocketSession session) {
        chat.removeSessionAndHandleExit(ROOM, session, message(MessageType.CLOSE));
    }

    private ChatMessageDto message(MessageType type) {
        ChatMessageDto message = new ChatMessageDto();
        message.setType(type);
        message.setRoomId(ROOM);
        return message;
    }

    private void expectCount(int expected) throws Exception {
        mvc.perform(get("/chat/list").header("Authorization", authorization)).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.roomId == 'occupancy-room')].roomType", contains("GENERAL")))
                .andExpect(jsonPath("$[?(@.roomId == 'occupancy-room')].participantCount", contains(expected)))
                .andExpect(jsonPath("$[?(@.roomId == 'occupancy-empty')].roomType", contains("AGENT")))
                .andExpect(jsonPath("$[?(@.roomId == 'occupancy-empty')].participantCount", contains(0)))
                .andExpect(jsonPath("$[?(@.roomId == 'occupancy-deleted')]").isEmpty());
    }
}
