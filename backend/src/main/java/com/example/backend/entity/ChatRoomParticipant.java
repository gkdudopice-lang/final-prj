
package com.example.backend.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "chat_room_participant",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_room_participant",
                        columnNames = {"room_id", "user_id"}
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
public class ChatRoomParticipant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "room_id", nullable = false)
    private ChatRoom chatRoom;

    @Column(name = "user_id", nullable = false, length = 100)
    private String userId;

    @Column(name = "joined_at", nullable = false)
    private LocalDateTime joinedAt;

    @Column(name = "left_at")
    private LocalDateTime leftAt;

    @Column(nullable = false, length = 20)
    private String status;

    public ChatRoomParticipant(ChatRoom chatRoom, String userId) {
        this.chatRoom = chatRoom;
        this.userId = userId;
        this.joinedAt = LocalDateTime.now();
        this.status = "JOINED";
    }

    public void enter() {
        this.joinedAt = LocalDateTime.now();
        this.leftAt = null;
        this.status = "JOINED";
    }

    public void leave() {
        this.leftAt = LocalDateTime.now();
        this.status = "LEFT";
    }
}
