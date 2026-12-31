package com.example.backend.entity;

import com.example.backend.constant.Authority;
import com.example.backend.constant.Provider;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.ColumnDefault;

@Entity
@Table(name = "member", uniqueConstraints = {
        @UniqueConstraint(name = "uk_member_nickname", columnNames = "nickname"),
        // 같은 소셜 계정이 두 번 가입되는 것을 막음
        @UniqueConstraint(name = "uk_member_provider", columnNames = {"provider", "provider_id"})
})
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

    // 어디로 가입했는지 (기존 회원과 일반 가입은 LOCAL)
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @ColumnDefault("'LOCAL'")
    @Builder.Default
    private Provider provider = Provider.LOCAL;

    // 카카오·네이버·구글이 준 회원 번호 (일반 회원은 비어 있음)
    @Column(name = "provider_id", length = 100)
    private String providerId;

    public void updateProfile(String userId, String nickname) {
        this.userId = userId;
        this.nickname = nickname;
    }

    public void updatePwd(String pwd) {
        this.pwd = pwd;
    }
}
