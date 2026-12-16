package com.example.backend.entity;

import com.example.backend.constant.Authority;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "member", uniqueConstraints =
        @UniqueConstraint(name = "uk_member_nickname", columnNames = "nickname"))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Member {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false, unique = true, length = 50)
    private String userId;

    @Column(nullable = false)
    private String pwd;

    @Column(nullable = false, length = 30)
    private String nickname;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Authority authority;

    public void updateProfile(String userId, String nickname) {
        this.userId = userId;
        this.nickname = nickname;
    }

    public void updatePwd(String pwd) {
        this.pwd = pwd;
    }
}
