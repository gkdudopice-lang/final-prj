package com.example.backend.service;

import com.example.backend.dto.ChatMessageDto;
import com.example.backend.dto.ChatRoomResDto;
import com.example.backend.entity.ChatMessage;
import com.example.backend.entity.ChatRoom;
import com.example.backend.entity.MessageType;
import com.example.backend.repository.ChatMessageRepository;
import com.example.backend.repository.ChatRoomRepository;
import com.example.backend.security.SecurityUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.ConcurrentWebSocketSessionDecorator;
import tools.jackson.databind.json.JsonMapper;
import org.springframework.security.access.AccessDeniedException;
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

    private final ChatRoomRepository chatRoomRepository;
    private final ChatMessageRepository chatMessageRepository;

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
                .build();

        return chatRooms.computeIfAbsent(room.getRoomId(), id -> dto);
    }

    // 채팅방 생성
    @Transactional
    public ChatRoomResDto createRoom(String name) {

        String roomId = UUID.randomUUID().toString();

        // 현재 로그인한 사용자를 방장으로 지정
        String ownerUserId = SecurityUtil.currentUserId();

        ChatRoom room = new ChatRoom(roomId, name, ownerUserId);

        chatRoomRepository.save(room);

        ChatRoomResDto dto = ChatRoomResDto.builder()
                .roomId(roomId)
                .name(name)
                .regDate(room.getRegDate())
                .ownerUserId(ownerUserId)
                .build();

        chatRooms.put(roomId, dto);

        return dto;
    }
    // 방장만 채팅방 종료 가능
    @Transactional
    public void deleteRoom(String roomId) {

        // 1. 삭제되지 않은 채팅방인지 확인
        ChatRoom room = chatRoomRepository
                .findByRoomIdAndDeletedFalse(roomId)
                .orElseThrow(() ->
                        new IllegalArgumentException("존재하지 않는 채팅방입니다."));

        // 2. 현재 로그인한 사용자 ID 가져오기
        String currentUserId = SecurityUtil.currentUserId();

        // 3. 방장인지 확인
        if (!currentUserId.equals(room.getOwnerUserId())) {
            throw new AccessDeniedException("방장만 채팅방을 종료할 수 있습니다.");
        }

        // 4. 현재 접속 중인 방의 세션 정보 가져오기
        ChatRoomResDto activeRoom = chatRooms.get(roomId);

        // 5. 참여자에게 방 종료 메시지 생성
        ChatMessageDto closeMessage = new ChatMessageDto();
        closeMessage.setType(MessageType.ROOM_CLOSED);
        closeMessage.setRoomId(roomId);
        closeMessage.setSender("SYSTEM");
        closeMessage.setMessage("방장이 게임방을 종료했습니다.");

        // 6. 모든 참여자에게 종료 메시지 전송 후 연결 종료
        if (activeRoom != null) {
            TextMessage text = new TextMessage(
                    jsonMapper.writeValueAsString(closeMessage)
            );

            for (WebSocketSession session : activeRoom.getSessions()) {
                try {
                    if (session.isOpen()) {
                        session.sendMessage(text);
                    }
                } catch (IOException e) {
                    log.error("방 종료 메시지 전송 실패: {}", e.getMessage());
                } finally {
                    try {
                        if (session.isOpen()) {
                            session.close();
                        }
                    } catch (IOException e) {
                        log.error("WebSocket 종료 실패: {}", e.getMessage());
                    }
                }
            }
        }

        // 7. 해당 채팅방의 메시지 전체 삭제
        chatMessageRepository.deleteByChatRoom_RoomId(roomId);

        // 8. DB에서 채팅방 실제 삭제
        chatRoomRepository.delete(room);

        // 9. 서버 메모리에서 방 정보 제거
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

        chatMessageRepository.save(message);
    }
    // 입장: 세션 등록 + 입장 메시지
    public void addSessionAndHandleEnter(
            String roomId,
            WebSocketSession session,
            ChatMessageDto chat
    ) {

        ChatRoomResDto room = findRoomById(roomId);

        if (room == null) return;

        room.getSessions().add(
                new ConcurrentWebSocketSessionDecorator(session, 5000, 64 * 1024)
        );

        if (chat.getSender() != null) {
            chat.setMessage(chat.getSender() + "님이 입장했습니다.");
            sendMessageToAll(roomId, chat);
        }
    }

    // 퇴장: 세션 제거 + 퇴장 메시지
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
    }




