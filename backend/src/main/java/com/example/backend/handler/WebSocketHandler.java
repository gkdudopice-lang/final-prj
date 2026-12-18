package com.example.backend.handler;

import com.example.backend.dto.ChatMessageDto;
import com.example.backend.entity.MessageType;
import com.example.backend.service.ChatService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;

import org.springframework.web.socket.handler.TextWebSocketHandler;
import tools.jackson.databind.json.JsonMapper;

import java.util.Map;
import java.util.Objects;
import java.util.concurrent.ConcurrentHashMap;



@Slf4j
@Component
@RequiredArgsConstructor
public class WebSocketHandler extends TextWebSocketHandler {
    private final JsonMapper jsonMapper;
    private final ChatService chatService;

    private final Map<WebSocketSession, String> sessionRoomIdMap =
            new ConcurrentHashMap<>();

    @Override
    protected void handleTextMessage(
            WebSocketSession session,
            TextMessage message
    ) {

        ChatMessageDto chat =
                jsonMapper.readValue(message.getPayload(), ChatMessageDto.class);

        switch (chat.getType()) {

            // 채팅방 입장
            case ENTER -> {
                sessionRoomIdMap.put(session, chat.getRoomId());

                boolean entered = chatService.addSessionAndHandleEnter(
                        chat.getRoomId(), session, chat
                );

                // 정원 초과로 거부되면 입장 기록을 지움
                // (연결이 끊겨도 퇴장 처리·안내가 생기지 않고, 이 연결로는 메시지도 못 보냄)
                if (!entered) {
                    sessionRoomIdMap.remove(session);
                }

            }

            // 일반 메시지 전송
            case TALK -> {
                // 입장한 방에만 보낼 수 있음 (다른 방 ID 로 보내기 차단)
                if (!Objects.equals(sessionRoomIdMap.get(session), chat.getRoomId())) {
                    chatService.sendError(session, chat.getRoomId(), "입장하지 않은 채팅방입니다.");
                    return;
                }
                // AI 에이전트 방은 방장만 입력 가능 (화면 제한과 별개로 서버에서 최종 확인)
                String denied = chatService.talkDeniedReason(session, chat.getRoomId());
                if (denied != null) {
                    chatService.sendError(session, chat.getRoomId(), denied);
                    return;
                }

                chatService.saveChatMessage(session, chat);

                chatService.sendMessageToAll(
                        chat.getRoomId(), chat
                );

                // AI 에이전트 방이면 AI Agent 가 답변 (남은 질문 수 안내)
                chatService.replyFromAgent(chat.getRoomId());
            }

            // 채팅방 퇴장
            case CLOSE -> {
                String roomId = sessionRoomIdMap.remove(session);

                if (roomId != null) {

                    chatService.removeSessionAndHandleExit(
                            roomId, session, chat
                    );

                }
            }
        }
    }

    // 브라우저 종료 등으로 연결이 끊긴 경우
    @Override
    public void afterConnectionClosed(
            WebSocketSession session,
            CloseStatus status
    ) {

        String roomId = sessionRoomIdMap.remove(session);

        if (roomId != null) {

            ChatMessageDto chat = new ChatMessageDto();

            chat.setType(MessageType.CLOSE);
            chat.setRoomId(roomId);

            chatService.removeSessionAndHandleExit(
                    roomId, session, chat
            );

        }

        log.info("연결 종료: {} ({})", session.getId(), status);
    }
}
