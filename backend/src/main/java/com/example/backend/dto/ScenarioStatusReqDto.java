package com.example.backend.dto;

import com.example.backend.constant.ScenarioStatus;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class ScenarioStatusReqDto {

    private ScenarioStatus status;
    private String adminMemo;
}