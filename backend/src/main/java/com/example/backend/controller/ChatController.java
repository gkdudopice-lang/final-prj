package com.example.backend.controller;

import com.example.backend.dto.ChatParticipantResDto;
import com.example.backend.dto.ChatRoomListDto;
import com.example.backend.dto.ChatRoomReqDto;
import com.example.backend.dto.ChatRoomResDto;
import com.example.backend.entity.ChatRoomParticipant;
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

    // 채팅방 생성
    @PostMapping("/new")
    public ResponseEntity<String> createRoom(
            @RequestBody ChatRoomReqDto dto
    ) {
        return ResponseEntity.ok(
                chatService.createRoom(dto.name()).getRoomId()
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

    // 참가자 목록 조회
    @GetMapping("/room/{roomId}/participants")
    public ResponseEntity<List<ChatParticipantResDto>> participants(
            @PathVariable String roomId
    ) {
        if (chatService.findRoomById(roomId) == null) {
            return ResponseEntity.notFound().build();
        }

        List<ChatParticipantResDto> result =
                chatService.findParticipants(roomId)
                        .stream()
                        .map(p -> new ChatParticipantResDto(
                                p.getUserId(),
                                p.getJoinedAt(),
                                p.getStatus()
                        ))
                        .toList();

        return ResponseEntity.ok(result);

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
