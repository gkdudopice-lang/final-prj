package com.example.backend.repository;

import com.example.backend.entity.Scenario;
import com.example.backend.constant.ScenarioStatus;
import com.example.backend.constant.ScenarioType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ScenarioRepository
        extends JpaRepository<Scenario, Long> {

    // 전체 시나리오 목록
    List<Scenario> findAllByOrderByIdDesc();

    // 특정 회원이 작성한 시나리오
    List<Scenario> findByMember_IdOrderByIdDesc(Long memberId);

    // 특정 검토 상태의 시나리오
    List<Scenario> findByStatusOrderByIdDesc(ScenarioStatus status);

    // 일반 회원 제안 목록
    List<Scenario> findByTypeOrderByIdDesc(ScenarioType type);

    // 등록 유형과 검토 상태로 조회
    List<Scenario> findByTypeAndStatusOrderByIdDesc(
            ScenarioType type,
            ScenarioStatus status
    );
}