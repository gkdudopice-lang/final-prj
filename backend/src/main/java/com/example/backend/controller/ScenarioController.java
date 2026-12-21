package com.example.backend.controller;

import com.example.backend.dto.ScenarioReqDto;
import com.example.backend.dto.ScenarioResDto;
import com.example.backend.dto.ScenarioStatusReqDto;
import com.example.backend.service.ScenarioService;
import com.example.backend.entity.Scenario;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Encoding;

import java.util.List;

@RestController
@RequestMapping("/scenarios")
@RequiredArgsConstructor
public class ScenarioController {

    private final ScenarioService scenarioService;


    // 시나리오 제안 등록
    @PostMapping(consumes = {"multipart/form-data"})
    public ResponseEntity<Long> create(
            @RequestPart("dto") ScenarioReqDto dto,
            @RequestPart(value = "file", required = false) MultipartFile file) {

        return ResponseEntity.ok(scenarioService.create(dto, file));
    }


    // 내가 제출한 시나리오 조회
    @GetMapping("/my")
    public ResponseEntity<List<ScenarioResDto>> findMyScenarios() {
        return ResponseEntity.ok(
                scenarioService.findMyScenarios()
        );
    }

    // 내 시나리오 수정
    @PutMapping("/{id}")
    public ResponseEntity<Void> update(
            @PathVariable Long id,
            @RequestBody ScenarioReqDto dto) {
        scenarioService.update(id, dto);
        return ResponseEntity.ok().build();
    }

    // 내 시나리오 삭제
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @PathVariable Long id) {
        scenarioService.delete(id);
        return ResponseEntity.noContent().build();
    }

    // 관리자: 전체 시나리오 조회
    @GetMapping("/admin")
    public ResponseEntity<List<ScenarioResDto>> findAll() {
        return ResponseEntity.ok(
                scenarioService.findAll()
        );
    }

    // 관리자: 승인 및 반려
    @PutMapping("/admin/{id}/status")
    public ResponseEntity<Void> updateStatus(
            @PathVariable Long id,
            @RequestBody ScenarioStatusReqDto dto) {
        scenarioService.updateStatus(id, dto);
        return ResponseEntity.ok().build();
    }
    // PDF 파일 다운로드
    @GetMapping("/{id}/pdf")
    public ResponseEntity<byte[]> downloadPdf(@PathVariable Long id) {

        Scenario scenario = scenarioService.findPdf(id);

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + scenario.getPdfOriginalName() + "\"")
                .contentType(MediaType.APPLICATION_PDF)
                .body(scenario.getPdfData());
    }
    // 관리자: 시나리오 직접 등록
    @Operation(
            requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(
                    content = @Content(
                            encoding = {
                                    @Encoding(
                                            name = "dto",
                                            contentType = MediaType.APPLICATION_JSON_VALUE
                                    )
                            }
                    )
            )
    )
    @PostMapping(value = "/admin", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Long> createByAdmin(
            @RequestPart("dto") ScenarioReqDto dto,
            @RequestPart(value = "file", required = false) MultipartFile file) {

        return ResponseEntity.ok(
                scenarioService.createByAdmin(dto, file)
        );
    }
}