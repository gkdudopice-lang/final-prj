package com.example.backend.handler;

import com.example.backend.dto.ChatMessageDto;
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
            @Qualifier("agentExecutor") ThreadPoolTaskExecutor agentExecutor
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

                // 현재 WebSocket이 입장한 방인지 확인
                if (!Objects.equals(
                        sessionRoomIdMap.get(session),
                        chat.getRoomId()
                )) {
                    chatService.sendError(
                            session,
                            chat.getRoomId(),
                            "입장하지 않은 채팅방입니다."
                    );
                    return;
                }

                // 방장 권한 및 질문 횟수 확인
                String denied = chatService.talkDeniedReason(
                        session,
                        chat.getRoomId()
                );

                if (denied != null) {
                    chatService.sendError(
                            session,
                            chat.getRoomId(),
                            denied
                    );
                    return;
                }

                // 일반 채팅 / AI 질문 MySQL 저장
                chatService.saveChatMessage(session, chat);

                // 기존 WebSocket 채팅 전송
                chatService.sendMessageToAll(
                        chat.getRoomId(),
                        chat
                );

                // AGENT 방에서만 OpenAI Agent 실행
                if (chatService.isAgentRoom(chat.getRoomId())) {

                    String agentRoomId = chat.getRoomId();
                    String question = chat.getMessage();

                    agentExecutor.execute(() -> {
                        try {
                            chatService.replyFromAgent(
                                    agentRoomId,
                                    question
                            );
                        } catch (Exception e) {
                            log.error(
                                    "AI Agent 비동기 처리 실패. roomId={}",
                                    agentRoomId,
                                    e
                            );
                        }
                    });
                }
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
