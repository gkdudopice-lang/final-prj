
package com.example.backend.service;

import com.example.backend.constant.ScenarioStatus;
import com.example.backend.constant.ScenarioType;
import com.example.backend.dto.ScenarioReqDto;
import com.example.backend.dto.ScenarioResDto;
import com.example.backend.dto.ScenarioStatusReqDto;
import com.example.backend.entity.Games;
import com.example.backend.entity.Member;
import com.example.backend.entity.Scenario;
import com.example.backend.rag.client.RagClient;
import com.example.backend.repository.MemberRepository;
import com.example.backend.repository.ScenarioRepository;
import com.example.backend.security.SecurityUtil;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import com.example.backend.dto.GamesReqDto;
import com.example.backend.constant.Authority;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.web.client.RestClient;
import java.net.http.HttpClient;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

import java.util.Objects;

import java.io.IOException;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class ScenarioService {

    private final ScenarioRepository scenarioRepository;
    private final MemberRepository memberRepository;
    private final GamesService gamesService;
    private final RagClient ragClient;
    @Value("${python.pdf-parser-url}")
    private String pythonPdfParserUrl;

    // 시나리오 제안 등록
    public Long create(ScenarioReqDto dto, MultipartFile file) {

        String userId = SecurityUtil.currentUserId();

        Member member = memberRepository.findByUserId(userId)
                .orElseThrow(() -> new IllegalArgumentException("회원을 찾을 수 없습니다."));

        Scenario scenario = Scenario.builder()
                .member(member)
                .title(dto.getTitle())
                .content(dto.getContent())
                .status(ScenarioStatus.PENDING)
                .type(ScenarioType.PROPOSAL)
                .build();


        if (file != null && !file.isEmpty()) {
            try {
                scenario.updatePdf(
                        file.getOriginalFilename(),
                        file.getBytes()
                );
            } catch (IOException e) {
                throw new IllegalStateException("PDF 파일 저장에 실패했습니다.", e);
            }
        }

        return scenarioRepository.save(scenario).getId();
    }

    // 관리자: 시나리오 직접 등록
    public Long createByAdmin(ScenarioReqDto dto, MultipartFile file) {

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("PDF 파일은 필수입니다.");
        }

        String userId = SecurityUtil.currentUserId();

        Member member = memberRepository.findByUserId(userId)
                .orElseThrow(() -> new IllegalArgumentException("회원을 찾을 수 없습니다."));

        Scenario scenario = Scenario.builder()
                .member(member)
                .title(dto.getTitle())
                .content(dto.getContent())
                .status(ScenarioStatus.PENDING)
                .type(ScenarioType.ADMIN)
                .build();

        try {
            scenario.updatePdf(
                    file.getOriginalFilename(),
                    file.getBytes()
            );
        } catch (IOException e) {
            throw new IllegalStateException("PDF 파일 저장에 실패했습니다.", e);
        }

        // Python API로 PDF 분석
        GamesReqDto gamesDto = parsePdf(scenario);

        // 분석 결과를 Games 테이블에 저장
        Games game = gamesService.createGame(gamesDto);

        ragClient.uploadScenario(
                scenario.getPdfData(),
                scenario.getPdfOriginalName(),
                game.getId()
        );

        // 게임 저장 성공 후 시나리오 승인
        scenario.updateStatus(ScenarioStatus.APPROVED);

        return scenarioRepository.save(scenario).getId();
    }
    // 내가 제출한 시나리오 조회
    @Transactional(readOnly = true)
    public List<ScenarioResDto> findMyScenarios() {

        String userId = SecurityUtil.currentUserId();

        Member member = memberRepository.findByUserId(userId)
                .orElseThrow(() -> new IllegalArgumentException("회원을 찾을 수 없습니다."));

        return scenarioRepository
                .findByMember_IdOrderByIdDesc(member.getId())
                .stream()
                .map(ScenarioResDto::new)
                .toList();
    }

    // 관리자: 일반 회원 제안 목록 조회
    @Transactional(readOnly = true)
    public List<ScenarioResDto> findAll() {

        return scenarioRepository
                .findByTypeOrderByIdDesc(ScenarioType.PROPOSAL)
                .stream()
                .map(ScenarioResDto::new)
                .toList();
    }

    // 시나리오 상세 조회
    @Transactional(readOnly = true)
    public ScenarioResDto findById(Long id) {

        Scenario scenario = scenarioRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("시나리오를 찾을 수 없습니다."));

        return new ScenarioResDto(scenario);
    }
    // PDF 파일 조회
    @Transactional(readOnly = true)
    public Scenario findPdf(Long id) {

        String userId = SecurityUtil.currentUserId();

        Scenario scenario = scenarioRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("시나리오를 찾을 수 없습니다."));

        Member member = memberRepository.findByUserId(userId)
                .orElseThrow(() -> new IllegalArgumentException("회원을 찾을 수 없습니다."));

        boolean isWriter = scenario.getMember().getUserId().equals(userId);
        boolean isAdmin = member.getAuthority() == Authority.ROLE_ADMIN;

        if (!isWriter && !isAdmin) {
            throw new IllegalArgumentException("PDF를 다운로드할 권한이 없습니다.");
        }

        if (scenario.getPdfData() == null || scenario.getPdfData().length == 0) {
            throw new IllegalArgumentException("첨부된 PDF가 없습니다.");
        }

        return scenario;
    }

    // 시나리오 수정
    public void update(Long id, ScenarioReqDto dto) {

        String userId = SecurityUtil.currentUserId();

        Scenario scenario = scenarioRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("시나리오를 찾을 수 없습니다."));

        checkWriter(scenario, userId);

        scenario.update(dto.getTitle(), dto.getContent());
    }

    // 시나리오 삭제
    public void delete(Long id) {

        String userId = SecurityUtil.currentUserId();

        Scenario scenario = scenarioRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("시나리오를 찾을 수 없습니다."));

        checkWriter(scenario, userId);

        scenarioRepository.delete(scenario);
    }

    // 관리자: 시나리오 승인 및 반려
    public void updateStatus(Long id, ScenarioStatusReqDto dto) {

        Scenario scenario = scenarioRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("시나리오를 찾을 수 없습니다."));

        if (dto.getStatus() == null ||
                (dto.getStatus() != ScenarioStatus.APPROVED &&
                        dto.getStatus() != ScenarioStatus.REJECTED)) {

            throw new IllegalArgumentException("잘못된 검토 상태입니다.");
        }

        // 이미 처리된 시나리오는 다시 승인하거나 반려할 수 없음
        if (scenario.getStatus() != ScenarioStatus.PENDING) {
            throw new IllegalStateException("이미 검토가 완료된 시나리오입니다.");
        }

        // 승인할 때만 PDF 분석 및 게임 등록
        if (dto.getStatus() == ScenarioStatus.APPROVED) {

            GamesReqDto gamesDto = parsePdf(scenario);

            Games game = gamesService.createGame(gamesDto);

            ragClient.uploadScenario(
                    scenario.getPdfData(),
                    scenario.getPdfOriginalName(),
                    game.getId()
            );
        }

        // 승인 또는 반려 상태 변경
        scenario.updateStatus(dto.getStatus());
    }
    // 작성자 확인
    private void checkWriter(Scenario scenario, String userId) {

        if (!scenario.getMember().getUserId().equals(userId)) {
            throw new IllegalArgumentException(
                    "시나리오 작성자만 수정하거나 삭제할 수 있습니다."
            );
        }
    }
    // Python API로 PDF 전송 후 게임 데이터 반환
    private GamesReqDto parsePdf(Scenario scenario) {

        if (scenario.getPdfData() == null ||
                scenario.getPdfData().length == 0) {
            throw new IllegalArgumentException("첨부된 PDF가 없습니다.");
        }

        String fileName = Objects.requireNonNullElse(
                scenario.getPdfOriginalName(), "scenario.pdf"
        );

        RestClient restClient = RestClient.builder()
                .requestFactory(new JdkClientHttpRequestFactory(
                        HttpClient.newBuilder()
                                .version(HttpClient.Version.HTTP_1_1)
                                .build()
                ))
                .build();

        GamesReqDto result = restClient.post()
                .uri(pythonPdfParserUrl)
                .contentType(MediaType.APPLICATION_PDF)
                .header("X-Filename",
                        URLEncoder.encode(fileName, StandardCharsets.UTF_8))
                .body(scenario.getPdfData())
                .retrieve()
                .body(GamesReqDto.class);

        if (result == null) {
            throw new IllegalStateException("Python PDF 분석 결과가 없습니다.");
        }

        return result;
    }
}
