
package com.example.backend.dto;

import com.example.backend.entity.MessageType;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class ChatMessageDto {

    private MessageType type;
    private String roomId;
    private String sender;     // 보낸 사람 userId (내 메시지 판별·DB 저장용)
    private String nickname;   // 화면에 보여줄 닉네임 (서버가 채움)
    private String message;
    private String explanation; // GAME_ENDED 시나리오 해설 (truth)
}
