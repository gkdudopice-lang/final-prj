
package com.example.backend.handler;

import com.example.backend.dto.ChatMessageDto;
import com.example.backend.entity.ChatMessage;
import com.example.backend.entity.MessageType;
import com.example.backend.service.ChatService;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;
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
public class WebSocketHandler extends TextWebSocketHandler {

    private final JsonMapper jsonMapper;
    private final ChatService chatService;
    private final ThreadPoolTaskExecutor agentExecutor;

    private final Map<WebSocketSession, String> sessionRoomIdMap =
            new ConcurrentHashMap<>();

    public WebSocketHandler(
            JsonMapper jsonMapper,
            ChatService chatService,
            @Qualifier("agentExecutor")
            ThreadPoolTaskExecutor agentExecutor
    ) {
        this.jsonMapper = jsonMapper;
        this.chatService = chatService;
        this.agentExecutor = agentExecutor;
    }

    @Override
    protected void handleTextMessage(
            WebSocketSession session,
            TextMessage message
    ) {

        ChatMessageDto chat =
                jsonMapper.readValue(
                        message.getPayload(),
                        ChatMessageDto.class
                );

        switch (chat.getType()) {

            // ========================================
            // 채팅방 입장
            // ========================================
            case ENTER -> {

                sessionRoomIdMap.put(
                        session,
                        chat.getRoomId()
                );

                boolean entered =
                        chatService.addSessionAndHandleEnter(
                                chat.getRoomId(),
                                session,
                                chat
                        );

                // 입장 실패 시 세션 기록 제거
                if (!entered) {
                    sessionRoomIdMap.remove(session);
                }
            }

            // ========================================
            // 일반 채팅 / AI Agent 질문
            // ========================================
            case TALK -> {

                String roomId = chat.getRoomId();

                // 1. 입장한 채팅방인지 검증
                if (!Objects.equals(
                        sessionRoomIdMap.get(session),
                        roomId
                )) {

                    chatService.sendError(
                            session,
                            roomId,
                            "입장하지 않은 채팅방입니다."
                    );

                    return;
                }

                // 2. 방장 권한 및 질문 횟수 검증
                String denied =
                        chatService.talkDeniedReason(
                                session,
                                roomId
                        );

                if (denied != null) {

                    chatService.sendError(
                            session,
                            roomId,
                            denied
                    );

                    return;
                }

                // 3. MySQL에 메시지 저장
                // 저장된 messageId를 받도록 변경
                ChatMessage savedMessage =
                        chatService.saveChatMessage(
                                session,
                                chat
                        );

                // 4. WebSocket으로 채팅 전송
                chatService.sendMessageToAll(
                        roomId,
                        chat
                );

                // 5. Agent 채팅방인지 확인
                if (chatService.isAgentRoom(roomId)) {

                    String agentRoomId = roomId;
                    String question = chat.getMessage();

                    // 저장된 질문의 고유 ID
                    Long messageId =
                            savedMessage.getMessageId();

                    // 6. AI Agent 비동기 실행
                    agentExecutor.execute(() -> {

                        try {

                            chatService.replyFromAgent(
                                    agentRoomId,
                                    question,
                                    messageId
                            );

                        } catch (Exception e) {

                            log.error(
                                    "AI Agent 비동기 처리 실패. roomId={}, messageId={}",
                                    agentRoomId,
                                    messageId,
                                    e
                            );
                        }
                    });
                }
            }

            // ========================================
            // 채팅방 퇴장
            // ========================================
            case CLOSE -> {

                String roomId =
                        sessionRoomIdMap.remove(session);

                if (roomId != null) {

                    chatService.removeSessionAndHandleExit(
                            roomId,
                            session,
                            chat
                    );
                }
            }
        }
    }

    // ========================================
    // WebSocket 연결 종료
    // ========================================
    @Override
    public void afterConnectionClosed(
            WebSocketSession session,
            CloseStatus status
    ) {

        String roomId =
                sessionRoomIdMap.remove(session);

        if (roomId != null) {

            ChatMessageDto chat =
                    new ChatMessageDto();

            chat.setType(MessageType.CLOSE);
            chat.setRoomId(roomId);

            chatService.removeSessionAndHandleExit(
                    roomId,
                    session,
                    chat
            );
        }

        log.info(
                "연결 종료: {} ({})",
                session.getId(),
                status
        );
    }
}
