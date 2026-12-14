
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
import org.springframework.web.socket.handler.ConcurrentWebSocketSessionDecorator;
import tools.jackson.databind.json.JsonMapper;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Component
@RequiredArgsConstructor
public class WebSocketHandler extends TextWebSocketHandler {

    private final JsonMapper jsonMapper;
    private final ChatService chatService;

    // 접속 세션별 채팅방 ID 관리
    private final Map<WebSocketSession, String> sessionRoomIdMap =
            new ConcurrentHashMap<>();

    // 입장 처리
    @Override
    protected void handleTextMessage(
            WebSocketSession session,
            TextMessage message
    ) throws Exception {

        String userId = (String) session.getAttributes().get("userId");

        if (userId == null) {
            session.close(CloseStatus.NOT_ACCEPTABLE);
            return;
        }

        ChatMessageDto chat =
                jsonMapper.readValue(message.getPayload(), ChatMessageDto.class);

        log.info("WebSocket 수신: type={}, userId={}, roomId={}",
                chat.getType(), userId, chat.getRoomId());

        switch (chat.getType()) {

            case ENTER -> {

                String roomId = chat.getRoomId();

                if (roomId == null || roomId.isBlank()) {
                    session.close(CloseStatus.BAD_DATA);
                    return;
                }

                // 이미 입장한 세션이면 중복 입장 방지
                if (sessionRoomIdMap.containsKey(session)) {
                    return;
                }

                // 채팅방 존재 여부 확인
                if (chatService.findRoomById(roomId) == null) {
                    session.close(CloseStatus.NOT_ACCEPTABLE);
                    return;
                }

                chat.setSender(userId);
                chat.setMessage(userId + "님이 입장했습니다.");

                // 참가자 DB 저장
                chatService.enterParticipant(roomId, userId);

                // 세션 등록
                sessionRoomIdMap.put(session, roomId);

                chatService.addSessionAndHandleEnter(
                        roomId, session, chat
                );

                // 입장 메시지 DB 저장
                chatService.saveChatMessage(chat);
            }

            case TALK -> {

                String roomId = sessionRoomIdMap.get(session);

                // 입장하지 않은 세션의 메시지 차단
                if (roomId == null || !roomId.equals(chat.getRoomId())) {
                    return;
                }

                // 실제 인증된 사용자 ID로 덮어쓰기
                chat.setSender(userId);

                chatService.saveChatMessage(chat);

                chatService.sendMessageToAll(roomId, chat);
            }

            case CLOSE -> {

                String roomId = sessionRoomIdMap.remove(session);

                if (roomId == null) {
                    return;
                }

                chat.setRoomId(roomId);
                chat.setSender(userId);
                chat.setMessage(userId + "님이 퇴장했습니다.");

                chatService.removeSessionAndHandleExit(
                        roomId, session, chat
                );

                // 참가자 상태 변경
                chatService.leaveParticipant(roomId, userId);

                // 퇴장 메시지 저장
                chatService.saveChatMessage(chat);
            }

            default -> log.warn("허용되지 않은 메시지 유형: {}", chat.getType());
        }
    }

    // 브라우저 종료 및 비정상 연결 종료 처리
    @Override
    public void afterConnectionClosed(
            WebSocketSession session,
            CloseStatus status
    ) {

        String roomId = sessionRoomIdMap.remove(session);

        if (roomId != null) {

            String userId = (String) session.getAttributes().get("userId");

            if (userId != null) {

                ChatMessageDto chat = new ChatMessageDto();

                chat.setType(MessageType.CLOSE);
                chat.setRoomId(roomId);
                chat.setSender(userId);
                chat.setMessage(userId + "님이 퇴장했습니다.");

                // 이미 삭제된 방이라면 퇴장 기록을 추가로 저장하지 않음
                if (chatService.findRoomById(roomId) != null) {

                    chatService.removeSessionAndHandleExit(
                            roomId, session, chat
                    );

                    chatService.leaveParticipant(roomId, userId);

                    chatService.saveChatMessage(chat);
                }
            }
        }

        log.info("WebSocket 연결 종료: sessionId={}, status={}",
                session.getId(), status);
    }
}
