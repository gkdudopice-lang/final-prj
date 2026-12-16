package com.example.backend.entity;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "member_photo")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class MemberPhoto {
    @Id
    private Long memberId;

    @MapsId
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "member_id")
    private Member member;

    @Getter
    @Lob
    @Column(nullable = false, length = 1048576)
    private byte[] photo;

    public MemberPhoto(Member member) {
        this.member = member;
    }

    public void replace(byte[] photo) {
        this.photo = photo;
    }
}
