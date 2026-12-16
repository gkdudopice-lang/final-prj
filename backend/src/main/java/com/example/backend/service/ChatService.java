package com.example.backend.service;

import com.example.backend.dto.ChatMessageDto;
import com.example.backend.dto.ChatRoomResDto;
import com.example.backend.entity.ChatMessage;
import com.example.backend.entity.ChatRoom;
import com.example.backend.entity.ChatRoomParticipant;
import com.example.backend.entity.MessageType;
import com.example.backend.rag.dto.ChatIndexReqDto;
import com.example.backend.repository.ChatMessageRepository;
import com.example.backend.repository.ChatRoomParticipantRepository;
import com.example.backend.repository.ChatRoomRepository;
import com.example.backend.security.SecurityUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.ConcurrentWebSocketSessionDecorator;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
@RequiredArgsConstructor
public class ChatService {

    private final JsonMapper jsonMapper;
    private final ChatRoomParticipantRepository participantRepository;
    private final ChatRoomRepository chatRoomRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final ApplicationEventPublisher eventPublisher;
    // 현재 접속한 WebSocket 세션 관리
    private final Map<String, ChatRoomResDto> chatRooms = new ConcurrentHashMap<>();

    @Transactional(readOnly = true)
    public List<ChatRoomResDto> findAllRoom() {
        return chatRoomRepository.findAllByDeletedFalse()
                .stream()
                .map(this::toDto)
                .toList();
    }


    // 채팅방 조회 - 삭제된 방 제외
    @Transactional(readOnly = true)
    public ChatRoomResDto findRoomById(String roomId) {
        return chatRoomRepository.findByRoomIdAndDeletedFalse(roomId)
                .map(this::toDto)
                .orElse(null);
    }

    // Entity를 DTO로 변환
    private ChatRoomResDto toDto(ChatRoom room) {
        ChatRoomResDto dto = ChatRoomResDto.builder()
                .roomId(room.getRoomId())
                .name(room.getName())
                .regDate(room.getRegDate())
                .ownerUserId(room.getOwnerUserId())
                .roomType(room.getRoomType())
                .build();

        return chatRooms.computeIfAbsent(room.getRoomId(), id -> dto);
    }

    // 채팅방 생성
    @Transactional
    public void deleteRoom(String roomId) {

        ChatRoom room = chatRoomRepository
                .findByRoomIdAndDeletedFalse(roomId)
                .orElseThrow(() ->
                        new IllegalArgumentException("존재하지 않는 채팅방입니다.")
                );

        // 방장 확인
        String currentUserId = SecurityUtil.currentUserId();

        if (!room.getOwnerUserId().equals(currentUserId)) {
            throw new IllegalStateException("방장만 채팅방을 종료할 수 있습니다.");
        }

        // 현재 접속 중인 세션에 종료 메시지 전송
        ChatRoomResDto activeRoom = chatRooms.get(roomId);

        if (activeRoom != null) {
            ChatMessageDto closeMessage = new ChatMessageDto();
            closeMessage.setType(MessageType.ROOM_CLOSED);
            closeMessage.setRoomId(roomId);
            closeMessage.setSender("SYSTEM");
            closeMessage.setMessage("방장이 게임방을 종료했습니다.");

            TextMessage text = new TextMessage(
                    jsonMapper.writeValueAsString(closeMessage)
            );

            for (WebSocketSession session : activeRoom.getSessions()) {
                try {
                    if (session.isOpen()) {
                        session.sendMessage(text);
                        session.close();
                    }
                } catch (IOException e) {
                    log.error("WebSocket 종료 실패: {}", e.getMessage());
                }
            }
        }

        // 참가자 기록 삭제
        participantRepository.deleteByChatRoom_RoomId(roomId);

        // 채팅 기록 삭제
        chatMessageRepository.deleteByChatRoom_RoomId(roomId);

        // 채팅방 삭제 상태 변경
        room.setDeleted(true);

        // 메모리에서 방 정보 제거
        chatRooms.remove(roomId);
    }


    @Transactional
    public void saveChatMessage(ChatMessageDto chat) {

        ChatRoom room = chatRoomRepository
                .findByRoomIdAndDeletedFalse(chat.getRoomId())
                .orElseThrow(() ->
                        new IllegalArgumentException("존재하지 않는 채팅방입니다.")
                );

        ChatMessage message = new ChatMessage(
                room,
                chat.getSender() == null ? "시스템" : chat.getSender(),
                chat.getMessage()
        );

        ChatMessage savedMessage = chatMessageRepository.save(message);
        // 실제 대화 메시지만 RAG 색인 대상으로 등록
        if (chat.getType() == MessageType.TALK) {

            ChatIndexReqDto request = new ChatIndexReqDto(
                    savedMessage.getMessageId(),
                    room.getRoomId(),
                    savedMessage.getSender(),
                    savedMessage.getMessage(),
                    savedMessage.getSentAT()
            );
        }
    }
    // 입장: 세션 등록 + DB 참가자 기록 + 입장 메시지
    @Transactional
    public void addSessionAndHandleEnter(
            String roomId,
            WebSocketSession session,
            ChatMessageDto chat
    ) {

        ChatRoomResDto room = findRoomById(roomId);

        if (room == null) return;

        room.getSessions().add(
                new ConcurrentWebSocketSessionDecorator(
                        session, 5000, 64 * 1024
                )
        );

        // DB에 참가자 입장 상태 저장
        if (chat.getSender() != null) {
            enterParticipant(roomId, chat.getSender());

            chat.setMessage(chat.getSender() + "님이 입장했습니다.");
            sendMessageToAll(roomId, chat);
        }
    }


    // 퇴장: 세션 제거 + DB 참가자 퇴장 상태 변경
    @Transactional
    public void removeSessionAndHandleExit(
            String roomId,
            WebSocketSession session,
            ChatMessageDto chat
    ) {

        ChatRoomResDto room = findRoomById(roomId);

        if (room == null) return;

        room.getSessions().removeIf(
                s -> s.getId().equals(session.getId())
        );

        if (chat.getSender() != null) {

            // DB에 참가자 퇴장 상태 반영
            leaveParticipant(roomId, chat.getSender());

            chat.setMessage(chat.getSender() + "님이 퇴장했습니다.");
            sendMessageToAll(roomId, chat);
        }

        // 마지막 사용자가 나가도 채팅방은 삭제하지 않음
    }


    // 같은 방 세션 전체에 전송
    public void sendMessageToAll(String roomId, ChatMessageDto chat) {

        ChatRoomResDto room = findRoomById(roomId);

        if (room == null) return;

        TextMessage text = new TextMessage(
                jsonMapper.writeValueAsString(chat)
        );

        for (WebSocketSession s : room.getSessions()) {

            try {
                if (s.isOpen()) {
                    s.sendMessage(text);
                }
            } catch (IOException e) {
                log.error("전송 실패: {}", e.getMessage());
            }
        }


        }
    // 참가자 입장 기록 저장
    @Transactional
    public void enterParticipant(String roomId, String userId) {

        ChatRoom room = chatRoomRepository
                .findByRoomIdAndDeletedFalse(roomId)
                .orElseThrow(() ->
                        new IllegalArgumentException("존재하지 않는 채팅방입니다.")
                );

        ChatRoomParticipant participant = participantRepository
                .findByChatRoom_RoomIdAndUserId(roomId, userId)
                .orElseGet(() -> new ChatRoomParticipant(room, userId));

        participant.enter();

        participantRepository.save(participant);
    }

    // 참가자 퇴장 상태 변경
    @Transactional
    public void leaveParticipant(String roomId, String userId) {

        participantRepository
                .findByChatRoom_RoomIdAndUserId(roomId, userId)
                .ifPresent(ChatRoomParticipant::leave);
    }

    @Transactional
    public List<ChatRoomResDto> createRoom(String name) {

        String gameRoomId = UUID.randomUUID().toString();
        String ownerUserId = SecurityUtil.currentUserId();

        // 왼쪽 일반 채팅방
        String generalRoomId = UUID.randomUUID().toString();

        ChatRoom generalRoom = new ChatRoom(
                generalRoomId,
                name,
                ownerUserId,
                ChatRoom.RoomType.GENERAL,
                gameRoomId
        );

        // 오른쪽 AI 에이전트 채팅방
        String agentRoomId = UUID.randomUUID().toString();

        ChatRoom agentRoom = new ChatRoom(
                agentRoomId,
                name,
                ownerUserId,
                ChatRoom.RoomType.AGENT,
                gameRoomId
        );

        chatRoomRepository.saveAll(List.of(generalRoom, agentRoom));

        ChatRoomResDto generalDto = toDto(generalRoom);
        ChatRoomResDto agentDto = toDto(agentRoom);

        return List.of(generalDto, agentDto);
    }


    // 현재 참가자와 퇴장한 참가자 전체 조회
    @Transactional(readOnly = true)
    public List<ChatRoomParticipant> findParticipants(String roomId) {
        return participantRepository.findByChatRoom_RoomId(roomId);
    }
    }





