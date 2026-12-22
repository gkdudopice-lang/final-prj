package com.example.backend.entity;

import com.example.backend.constant.ScenarioStatus;
import com.example.backend.constant.ScenarioType;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "scenario")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class Scenario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "member_id", nullable = false)
    private Member member;

    @Column(nullable = false, length = 100)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ScenarioStatus status;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private ScenarioType type = ScenarioType.PROPOSAL;

    @Column(columnDefinition = "TEXT")
    private String adminMemo;

    @Column(length = 255)
    private String pdfOriginalName;

    @Lob
    @Column(columnDefinition = "LONGBLOB")
    private byte[] pdfData;

    public void updateStatus(ScenarioStatus status, String adminMemo) {
        this.status = status;
        this.adminMemo = adminMemo;
    }

    public void update(String title, String content) {
        this.title = title;
        this.content = content;
    }
    public void updatePdf(String pdfOriginalName, byte[] pdfData) {
        this.pdfOriginalName = pdfOriginalName;
        this.pdfData = pdfData;
    }
    public void updateType(ScenarioType type) {
        this.type = type;
    }
}