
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
    private String sender;
    private String message;
}
