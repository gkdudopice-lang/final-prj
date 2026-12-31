package com.example.backend.controller;

import com.example.backend.dto.ChatParticipantResDto;
import com.example.backend.dto.ChatGameRoomsDto;
import com.example.backend.dto.ChatRoomListDto;
import com.example.backend.dto.ChatRoomReqDto;
import com.example.backend.dto.ChatRoomResDto;
import com.example.backend.service.ChatService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/chat")
@RequiredArgsConstructor
public class ChatController {

    private final ChatService chatService;

    @PostMapping("/new")
    public ResponseEntity<List<ChatRoomResDto>> createRoom(
            @RequestBody ChatRoomReqDto dto
    ) {
        return ResponseEntity.ok(
                chatService.createRoom(dto.name(), dto.gameId())
        );
    }

    // 채팅방 목록
    @GetMapping("/list")
    public ResponseEntity<List<ChatRoomListDto>> list() {
        return ResponseEntity.ok(chatService.findAllRoom());
    }

    // 채팅방 상세 조회
    @GetMapping("/room/{roomId}")
    public ResponseEntity<ChatRoomResDto> room(
            @PathVariable String roomId
    ) {
        ChatRoomResDto room = chatService.findRoomById(roomId);

        if (room == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(room);
    }

    // 같은 게임의 일반/AI 채팅방 ID 조회 (화면에서 WebSocket 2개 연결용)
    @GetMapping("/room/{roomId}/game")
    public ResponseEntity<ChatGameRoomsDto> gameRooms(
            @PathVariable String roomId
    ) {
        ChatGameRoomsDto rooms = chatService.findGameRooms(roomId);

        if (rooms == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(rooms);
    }

    // 참가자 목록 조회
    @GetMapping("/room/{roomId}/participants")
    public ResponseEntity<List<ChatParticipantResDto>> participants(
            @PathVariable String roomId
    ) {
        if (chatService.findRoomById(roomId) == null) {
            return ResponseEntity.notFound().build();
        }

        // 화면에 닉네임을 보여주기 위해 닉네임까지 담아서 반환
        return ResponseEntity.ok(chatService.findParticipantsWithNickname(roomId));

    }

    // 채팅방 종료
    @DeleteMapping("/room/{roomId}")
    public ResponseEntity<Void> deleteRoom(
            @PathVariable String roomId
    ) {
        chatService.deleteRoom(roomId);
        return ResponseEntity.noContent().build();
    }
}
