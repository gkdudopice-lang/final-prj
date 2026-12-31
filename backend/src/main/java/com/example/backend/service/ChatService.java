
package com.example.backend.service;

import com.example.backend.dto.ChatMessageDto;
import com.example.backend.dto.ChatParticipantResDto;
import com.example.backend.dto.ChatGameRoomsDto;
import com.example.backend.entity.Member;
import com.example.backend.dto.ChatRoomListDto;
import com.example.backend.config.WebSocketAuthInterceptor;
import com.example.backend.dto.ChatRoomResDto;
import com.example.backend.entity.ChatMessage;
import com.example.backend.entity.ChatRoom;
import com.example.backend.entity.ChatRoomParticipant;
import com.example.backend.entity.MessageType;
import com.example.backend.rag.dto.ChatIndexReqDto;
import com.example.backend.rag.event.ChatIndexEvent;
import com.example.backend.repository.*;
import com.example.backend.security.SecurityUtil;
import com.example.backend.rag.dto.AgentChatResDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.ConcurrentWebSocketSessionDecorator;
import tools.jackson.databind.json.JsonMapper;
import com.example.backend.rag.client.RagClient;
import java.io.IOException;
import com.example.backend.entity.Games;
import com.example.backend.repository.GamesRepository;
import java.time.LocalDateTime;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ChatService {
    private final GamesRepository gamesRepository;
    private final JsonMapper jsonMapper;
    private final ChatRoomParticipantRepository participantRepository;
    private final ChatRoomRepository chatRoomRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final ApplicationEventPublisher eventPublisher;
    private final MemberRepository memberRepository;
    private final RagClient ragClient;
    // 현재 접속한 WebSocket 세션 관리
    private final Map<String, ChatRoomResDto> chatRooms = new ConcurrentHashMap<>();

    @Transactional(readOnly = true)
    public List<ChatRoomListDto> findAllRoom() {
        return chatRoomRepository.findRoomsWithParticipantCount();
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

        // 방장의 아이디가 변경돼도 기존 WebSocket 세션은 그대로 유지한다.
        ChatRoomResDto active = chatRooms.computeIfAbsent(room.getRoomId(), id -> dto);
        active.setOwnerUserId(room.getOwnerUserId());
        return active;
    }

    // WebSocket 연결에 저장된 로그인 아이디 (WebSocketAuthInterceptor 가 토큰에서 꺼내 저장)
    private String sessionUserId(WebSocketSession session) {
        return (String) session.getAttributes().get(WebSocketAuthInterceptor.USER_ID_ATTR);
    }

    // 같은 회원의 재접속과 이전 연결 종료가 겹쳐도 참가 상태는 순서대로 변경한다.
    // (회원 행을 잠근 뒤 아이디 반환, 없는 회원이면 예외)
    private String participantLoginId(String userId) {
        return memberRepository.findForUpdateByUserId(userId).orElseThrow().getUserId();
    }

    // 채팅방 종료: 같은 게임에 속한 일반 채팅방과 AI 에이전트 채팅방을 함께 종료
    @Transactional
    public void deleteRoom(String roomId) {
        String currentUserId = SecurityUtil.currentUserId();

        ChatRoom room = chatRoomRepository
                .findByRoomIdAndDeletedFalse(roomId)
                .orElseThrow(() ->
                        new IllegalArgumentException("존재하지 않는 채팅방입니다.")
                );

        // 방장 확인
        if (!room.getOwnerUserId().equals(currentUserId)) {
            throw new IllegalStateException("방장만 채팅방을 종료할 수 있습니다.");
        }

        for (ChatRoom target : gameRooms(room)) {
            closeRoom(target);
        }
    }

    // 같은 게임의 방 목록 (게임 ID 가 없는 예전 방은 자기 자신만)
    private List<ChatRoom> gameRooms(ChatRoom room) {
        if (room.getGameRoomId() == null) {
            return List.of(room);
        }
        List<ChatRoom> rooms = chatRoomRepository.findByGameRoomIdAndDeletedFalse(room.getGameRoomId());
        return rooms.isEmpty() ? List.of(room) : rooms;
    }
    @Transactional(readOnly = true)
    public boolean isAgentRoom(String roomId) {
        return chatRoomRepository
                .findByRoomIdAndDeletedFalse(roomId)
                .map(room -> room.getRoomType() == ChatRoom.RoomType.AGENT)
                .orElse(false);
    }

    // 방 하나 종료: 접속자에게 종료 알림 → 연결 종료 → 기록 삭제 → 삭제 표시
    private void closeRoom(ChatRoom room) {
        String roomId = room.getRoomId();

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

    // 같은 게임의 일반/AI 채팅방 ID 조회 (화면에서 WebSocket 2개를 연결할 때 사용)
    @Transactional(readOnly = true)
    public ChatGameRoomsDto findGameRooms(String roomId) {
        ChatRoom room = chatRoomRepository.findByRoomIdAndDeletedFalse(roomId).orElse(null);
        if (room == null) return null;

        String generalRoomId = null;
        String agentRoomId = null;
        for (ChatRoom r : gameRooms(room)) {
            if (r.getRoomType() == ChatRoom.RoomType.AGENT) {
                agentRoomId = r.getRoomId();
            } else {
                generalRoomId = r.getRoomId();
            }
        }
        long used = agentRoomId == null ? 0 : agentQuestionsUsed(agentRoomId);
        return new ChatGameRoomsDto(
                room.getGameRoomId(), generalRoomId, agentRoomId,
                AGENT_QUESTION_LIMIT, used
        );
    }

    // 메시지를 보낼 수 있는지 확인. 보낼 수 있으면 null, 아니면 거부 사유
    // - 없는 방이면 거부
    // - AI 에이전트 방은 방장만 입력 가능 (보낸 사람은 토큰으로 인증된 회원 번호로 확인)
    @Transactional(readOnly = true)
    public String talkDeniedReason(WebSocketSession session, String roomId) {
        ChatRoom room = chatRoomRepository.findByRoomIdAndDeletedFalse(roomId).orElse(null);
        if (room == null) {
            return "존재하지 않는 채팅방입니다.";
        }
        if (room.isGameEnded()) {
            return "게임이 종료되어 채팅을 보낼 수 없습니다.";
        }
        if (room.getRoomType() != ChatRoom.RoomType.AGENT) {
            return null;
        }
        String senderUserId = sessionUserId(session);
        if (!room.getOwnerUserId().equals(senderUserId)) {
            return "방장만 입력할 수 있습니다.";
        }
        // 질문 수 제한 (게임 하나당 AGENT_QUESTION_LIMIT 개)
        if (agentQuestionsUsed(roomId) >= AGENT_QUESTION_LIMIT) {
            return "질문은 최대 " + AGENT_QUESTION_LIMIT + "개까지 할 수 있습니다.";
        }
        return null;
    }

    // AI 에이전트 답변. 정답이면 같은 게임의 두 채팅방을 함께 종료한다.
    @Transactional
    public void replyFromAgent(String agentRoomId, String question, Long messageId) {
        ChatRoom initialRoom = chatRoomRepository.findByRoomIdAndDeletedFalse(agentRoomId).orElse(null);
        if (initialRoom == null || initialRoom.getRoomType() != ChatRoom.RoomType.AGENT
                || initialRoom.isGameEnded()) return;

        Long gameId = initialRoom.getGameId();
        if (gameId == null) throw new IllegalStateException("게임방에 연결된 시나리오가 없습니다.");
        Games game = gamesRepository.findById(gameId)
                .orElseThrow(() -> new IllegalArgumentException("시나리오를 찾을 수 없습니다. gameId=" + gameId));

        String answer;
        boolean consumeQuestion = false;
        boolean isCorrect = false;
        try {
            AgentChatResDto result = ragClient.askAgent(
                    agentRoomId, gameId, question, game.getProblem(), game.getTruth());
            answer = result.answer();
            consumeQuestion = "success".equals(result.status()) && result.consumeQuestion()
                    && ("GAME".equals(result.questionType()) || "GUESS".equals(result.questionType()));
            isCorrect = "success".equals(result.status()) && result.isCorrect();
        } catch (Exception e) {
            log.error("AI Agent 답변 생성 실패. roomId={}, messageId={}", agentRoomId, messageId, e);
            answer = "AI Agent 응답을 생성하지 못했습니다. 잠시 후 다시 시도해 주세요.";
        }

        // AI 처리 완료 후 방 행을 잠그고 종료 여부를 다시 검사한다.
        // 동시에 도착한 정답 요청이 종료 이벤트를 중복 발행하지 않도록 한다.
        ChatRoom lockedRoom = chatRoomRepository.findForUpdateByRoomId(agentRoomId).orElse(null);
        if (lockedRoom == null || lockedRoom.isDeleted() || lockedRoom.isGameEnded()) return;

        ChatMessage questionMessage = chatMessageRepository.findById(messageId)
                .orElseThrow(() -> new IllegalArgumentException("질문 메시지를 찾을 수 없습니다. messageId=" + messageId));
        questionMessage.setConsumeQuestion(consumeQuestion);
        chatMessageRepository.save(questionMessage);

        long left = Math.max(AGENT_QUESTION_LIMIT - agentQuestionsUsed(agentRoomId), 0);
        String remain = left > 0 ? "남은 질문은 " + left + "개입니다."
                : "남은 질문은 0개입니다. 더 이상 질문할 수 없어요.";

        ChatMessageDto reply = new ChatMessageDto();
        reply.setType(MessageType.TALK);
        reply.setRoomId(agentRoomId);
        reply.setSender("AI_AGENT");
        reply.setNickname("AI Agent");
        reply.setMessage(isCorrect ? answer : answer + "\n\n" + remain);
        saveChatMessage(reply);

        // 트랜잭션 커밋 뒤에 전송하여 DB 상태와 화면의 종료 이벤트 순서를 맞춘다.
        final boolean correctAnswer = isCorrect;
        final List<ChatMessageDto> endEvents = new java.util.ArrayList<>();
        if (correctAnswer) {
            LocalDateTime endedAt = LocalDateTime.now();
            for (ChatRoom target : gameRooms(lockedRoom)) {
                target.setGameEnded(true);
                target.setEndedAt(endedAt);
                chatRoomRepository.save(target);

                ChatMessageDto event = new ChatMessageDto();
                event.setType(MessageType.GAME_ENDED);
                event.setRoomId(target.getRoomId());
                event.setSender("SYSTEM");
                event.setNickname("시스템");
                event.setMessage("게임이 종료되었습니다.");
                event.setExplanation(game.getTruth());
                endEvents.add(event);
            }
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                sendMessageToAll(agentRoomId, reply);
                for (ChatMessageDto event : endEvents) {
                    sendMessageToAll(event.getRoomId(), event);
                }
            }
        });
    }

    // AI 에이전트에게 할 수 있는 질문 수 (게임 하나당, 프론트 표시와 같은 값)
    public static final int AGENT_QUESTION_LIMIT = 20;

    // 질문으로 세지 않는 보낸 사람: AI 답변, 시스템 안내
    // (AI 답변을 저장할 때 sender 를 "AI_AGENT" 로 하면 질문 수에서 빠짐)
    private static final List<String> NOT_QUESTION_SENDERS = List.of("AI_AGENT", "SYSTEM", "시스템");

    // AI 에이전트 방에서 지금까지 한 질문 수 (DB 에 저장된 메시지 기준이라 재접속해도 유지)
    private long agentQuestionsUsed(String agentRoomId) {
        return chatMessageRepository
                .countByChatRoom_RoomIdAndConsumeQuestionTrue(agentRoomId);
    }

    // 보낸 사람 한 명에게만 거부 안내 전송
    public void sendError(WebSocketSession session, String roomId, String reason) {
        ChatMessageDto error = new ChatMessageDto();
        error.setType(MessageType.ERROR);
        error.setRoomId(roomId);
        error.setSender("SYSTEM");
        error.setMessage(reason);
        try {
            if (session.isOpen()) {
                session.sendMessage(new TextMessage(jsonMapper.writeValueAsString(error)));
            }
        } catch (IOException e) {
            log.error("거부 안내 전송 실패: {}", e.getMessage());
        }
    }

    // AI 에이전트 방인지 (입장/퇴장 안내를 생략할 때 사용)
    private boolean isAgentRoom(ChatRoomResDto room) {
        return room.getRoomType() == ChatRoom.RoomType.AGENT;
    }


    @Transactional
    public ChatMessage saveChatMessage(WebSocketSession session, ChatMessageDto chat) {
        chat.setSender(sessionUserId(session));
        chat.setNickname(nicknameOf(sessionUserId(session)));
        return saveChatMessage(chat);
    }

    private ChatMessage saveChatMessage(ChatMessageDto chat) {
        ChatRoom room = chatRoomRepository
                .findByRoomIdAndDeletedFalse(chat.getRoomId())
                .orElseThrow(() ->
                        new IllegalArgumentException("존재하지 않는 채팅방입니다.")
                );
        if (room.isGameEnded() && chat.getType() == MessageType.TALK
                && !"AI_AGENT".equals(chat.getSender())) {
            throw new IllegalStateException("게임이 종료되어 채팅을 보낼 수 없습니다.");
        }

        ChatMessage message = new ChatMessage(
                room,
                chat.getSender() == null ? "시스템" : chat.getSender(),
                chat.getMessage()
        );

        // MySQL에 채팅 메시지 저장
        ChatMessage savedMessage = chatMessageRepository.save(message);

        // AI Agent 채팅방에서 방장이 보낸 질문만 RAG 색인
        if (chat.getType() == MessageType.TALK
                && room.getRoomType() == ChatRoom.RoomType.AGENT
                && room.getOwnerUserId().equals(savedMessage.getSender())) {

            ChatIndexReqDto request = new ChatIndexReqDto(
                    savedMessage.getMessageId(),
                    room.getRoomId(),
                    savedMessage.getSender(),
                    savedMessage.getMessage(),
                    savedMessage.getSentAT()
            );

            // FastAPI 색인 요청 이벤트 발행
            eventPublisher.publishEvent(new ChatIndexEvent(request));

            log.info("RAG 색인 이벤트 발행. messageId={}",
                    savedMessage.getMessageId());
        }
        return savedMessage;
    }
    // 입장: 세션 등록 + DB 참가자 기록 + 입장 메시지
    // 한 게임방 최대 인원 (프론트 Home.js 의 MAX_PARTICIPANTS 와 같게 유지할 것)
    public static final int MAX_PARTICIPANTS = 6;

    // 입장 처리. 입장했으면 true, 정원이 차서 거부했으면 false
    @Transactional
    public boolean addSessionAndHandleEnter(
            String roomId,
            WebSocketSession session,
            ChatMessageDto chat
    ) {

        chat.setSender(participantLoginId(sessionUserId(session)));
        chat.setNickname(nicknameOf(sessionUserId(session)));
        ChatRoomResDto room = findRoomById(roomId);

        if (room == null) return false;
        // AI Agent 채팅방은 방장만 입장 가능


        // 정원 확인: 이미 참가 중인 사람(다른 탭 재접속 포함)은 통과, 새로 들어오는 사람만 확인
        if (chat.getSender() != null && isRoomFull(roomId, chat.getSender())) {
            sendRoomFull(session, roomId);
            return false;
        }

        room.getSessions().add(
                new ConcurrentWebSocketSessionDecorator(
                        session, 5000, 64 * 1024
                )
        );

        // 재접속 시에도 종료 상태와 해설을 다시 전달한다.
        ChatRoom currentRoom = chatRoomRepository.findByRoomIdAndDeletedFalse(roomId).orElse(null);
        if (currentRoom != null && currentRoom.isGameEnded()) {
            ChatMessageDto ended = new ChatMessageDto();
            ended.setType(MessageType.GAME_ENDED);
            ended.setRoomId(roomId);
            ended.setSender("SYSTEM");
            ended.setMessage("게임이 종료되었습니다.");
            if (currentRoom.getGameId() != null) {
                gamesRepository.findById(currentRoom.getGameId())
                        .ifPresent(g -> ended.setExplanation(g.getTruth()));
            }
            try {
                if (session.isOpen()) {
                    session.sendMessage(new TextMessage(jsonMapper.writeValueAsString(ended)));
                }
            } catch (IOException e) {
                log.error("게임 종료 상태 전송 실패: {}", e.getMessage());
            }
            return true;
        }

        // DB에 참가자 입장 상태 저장
        if (chat.getSender() != null) {
            enterParticipant(roomId, chat.getSender());

            // AI 에이전트 방은 입장 안내를 남기지 않음 (AI 대화 기록을 깨끗하게 유지)
            if (isAgentRoom(room)) return true;

            chat.setMessage(displayName(chat) + "님이 입장했습니다.");
            saveChatMessage(chat);
            sendMessageToAll(roomId, chat);
        }
        return true;
    }

    // 정원이 찼는지 확인 (나를 뺀 참가 중 인원이 최대 인원 이상이면 가득 참)
    // 방 행을 잠가서, 여러 명이 동시에 입장해도 한 명씩 확인·입장 처리됨
    private boolean isRoomFull(String roomId, String userId) {
        if (chatRoomRepository.findForUpdateByRoomId(roomId).isEmpty()) {
            return false;   // 없는 방은 아래 enterParticipant 에서 처리
        }
        long others = participantRepository
                .findByChatRoom_RoomIdAndStatus(roomId, "JOINED")
                .stream()
                .filter(p -> !p.getUserId().equals(userId))
                .count();
        return others >= MAX_PARTICIPANTS;
    }

    // 입장 거부 안내 (보낸 사람에게만)
    private void sendRoomFull(WebSocketSession session, String roomId) {
        ChatMessageDto full = new ChatMessageDto();
        full.setType(MessageType.ROOM_FULL);
        full.setRoomId(roomId);
        full.setSender("SYSTEM");
        full.setMessage("방이 가득 찼습니다. (최대 " + MAX_PARTICIPANTS + "명)");
        try {
            if (session.isOpen()) {
                session.sendMessage(new TextMessage(jsonMapper.writeValueAsString(full)));
            }
        } catch (IOException e) {
            log.error("정원 초과 안내 전송 실패: {}", e.getMessage());
        }
    }


    // 퇴장: 세션 제거 + DB 참가자 퇴장 상태 변경
    @Transactional
    public void removeSessionAndHandleExit(
            String roomId,
            WebSocketSession session,
            ChatMessageDto chat
    ) {

        String userId = sessionUserId(session);
        chat.setSender(participantLoginId(userId));
        chat.setNickname(nicknameOf(userId));
        ChatRoomResDto room = findRoomById(roomId);

        if (room == null) return;

        room.getSessions().removeIf(
                s -> s.getId().equals(session.getId())
        );

        // 같은 회원의 다른 탭이 남아 있으면 마지막 연결이 닫힐 때만 퇴장 처리한다.
        if (room.getSessions().stream()
                .anyMatch(s -> s.isOpen() && userId.equals(sessionUserId(s)))) {
            return;
        }

        if (chat.getSender() != null) {

            // DB에 참가자 퇴장 상태 반영
            leaveParticipant(roomId, chat.getSender());

            // AI 에이전트 방은 퇴장 안내를 남기지 않음
            if (isAgentRoom(room)) return;

            chat.setMessage(displayName(chat) + "님이 퇴장했습니다.");
            chat.setRoomId(roomId);
            saveChatMessage(chat);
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
    public List<ChatRoomResDto> createRoom(String name, Long gameId) {
        // 시나리오 ID가 전달되지 않으면 랜덤으로 선택
        if (gameId == null) {
            List<Long> gameIds = gamesRepository.findAll()
                    .stream()
                    .map(Games::getId)
                    .toList();

            if (gameIds.isEmpty()) {
                throw new IllegalStateException(
                        "등록된 시나리오가 없습니다."
                );
            }

            int randomIndex = java.util.concurrent.ThreadLocalRandom
                    .current()
                    .nextInt(gameIds.size());

            gameId = gameIds.get(randomIndex);
        }

// 전달된 시나리오 ID가 실제 존재하는지 확인
        if (!gamesRepository.existsById(gameId)) {
            throw new IllegalArgumentException(
                    "존재하지 않는 시나리오입니다. gameId=" + gameId
            );
        }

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
        // 일반 채팅방과 Agent 채팅방에 동일한 시나리오 연결
        generalRoom.setGameId(gameId);
        agentRoom.setGameId(gameId);

        chatRoomRepository.saveAll(List.of(generalRoom, agentRoom));

        ChatRoomResDto generalDto = toDto(generalRoom);
        ChatRoomResDto agentDto = toDto(agentRoom);

        return List.of(generalDto, agentDto);
    }


    // 아이디 → 닉네임
    private String nicknameOf(String userId) {
        if (userId == null) return null;
        return memberRepository.findByUserId(userId)
                .map(Member::getNickname)
                .orElse(null);
    }

    // 안내 문구에 쓸 이름: 닉네임이 있으면 닉네임, 없으면 userId
    private String displayName(ChatMessageDto chat) {
        return chat.getNickname() != null ? chat.getNickname() : chat.getSender();
    }

    // 참가자 목록 + 닉네임 (회원 조회는 한 번에)
    @Transactional(readOnly = true)
    public List<ChatParticipantResDto> findParticipantsWithNickname(String roomId) {
        List<ChatRoomParticipant> list = participantRepository.findByChatRoom_RoomId(roomId);

        Map<String, String> nicknames = memberRepository
                .findByUserIdIn(list.stream().map(ChatRoomParticipant::getUserId).toList())
                .stream()
                .collect(Collectors.toMap(Member::getUserId, Member::getNickname, (a, b) -> a));

        return list.stream()
                .map(p -> new ChatParticipantResDto(
                        p.getUserId(),
                        nicknames.getOrDefault(p.getUserId(), p.getUserId()),
                        p.getJoinedAt(),
                        p.getStatus()
                ))
                .toList();
    }

    // 현재 참가자와 퇴장한 참가자 전체 조회
    @Transactional(readOnly = true)
    public List<ChatRoomParticipant> findParticipants(String roomId) {
        return participantRepository.findByChatRoom_RoomId(roomId);
    }
    }






