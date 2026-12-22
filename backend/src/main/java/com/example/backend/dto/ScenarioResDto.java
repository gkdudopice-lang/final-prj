package com.example.backend.dto;

import com.example.backend.constant.ScenarioStatus;
import com.example.backend.constant.ScenarioType;
import com.example.backend.entity.Scenario;
import lombok.Getter;

@Getter
public class ScenarioResDto {

    private Long id;
    private Long memberId;
    private String nickname;
    private String title;
    private String content;
    private ScenarioStatus status;
    private ScenarioType type;
    private String adminMemo;
    private String pdfOriginalName;
    private boolean hasPdf;

    public ScenarioResDto(Scenario scenario) {
        this.id = scenario.getId();
        this.memberId = scenario.getMember().getId();
        this.nickname = scenario.getMember().getNickname();
        this.title = scenario.getTitle();
        this.content = scenario.getContent();
        this.status = scenario.getStatus();
        this.adminMemo = scenario.getAdminMemo();
        this.pdfOriginalName = scenario.getPdfOriginalName();
        this.hasPdf = scenario.getPdfData() != null;
        this.type = scenario.getType();
    }
}