package com.example.backend.service;

import com.example.backend.constant.Authority;
import com.example.backend.constant.Provider;
import com.example.backend.dto.GoogleUserInfo;
import com.example.backend.dto.KakaoUserInfo;
import com.example.backend.dto.NaverUserInfo;
import com.example.backend.dto.SignUpReqDto;
import com.example.backend.dto.TokenDto;
import com.example.backend.entity.Member;
import com.example.backend.entity.RefreshToken;
import com.example.backend.exception.CustomException;
import com.example.backend.repository.MemberRepository;
import com.example.backend.repository.RefreshTokenRepository;
import com.example.backend.security.TokenProvider;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.example.backend.dto.LoginResDto;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Locale;
import java.util.UUID;


@Slf4j  // log 메시지 출력을 위해 사용
@Service  // Spring Container에 Bean 등록
@Transactional // 트랜잭션 처리: 여러개의 물리적인 작업 단위를 한개의 논리적인 단위로 묶음
@RequiredArgsConstructor  // 생성자를 통한 의존성 주입을 자동으로 만들어 줌
public class AuthService {
    private final MemberRepository memberRepository;  // 생성자를 통한 의존성 주입
    private final RefreshTokenRepository refreshTokenRepository;  // 리플레시 토큰
    private final PasswordEncoder passwordEncoder;
    private final TokenProvider tokenProvider;
    private final MemberService memberService;
    private final KakaoOAuthService kakaoOAuthService; // 카카오 통신 부분
    private final NaverOAuthService naverOAuthService; // 네이버 통신 부분
    private final GoogleOAuthService googleOAuthService; // 구글 통신 부분

    // 회원 가입 여부 확인
    public boolean isDuplicatedEmail(String userId) {
        return memberRepository.existsByUserId(userId);
    }

    // 회원 가입
    public boolean signUp(SignUpReqDto dto) {
        if (dto.getPwd() == null || dto.getPwd().isBlank()) {
            throw new CustomException("INVALID_PASSWORD", "비밀번호를 입력해 주세요.");
        }
        // 회원가입 전용 규칙 (프론트 Signup.js 와 같게 유지할 것)
        // 아이디: 영문·숫자만
        String userId = dto.getUserId() == null ? "" : dto.getUserId().strip();
        if (!USER_ID_PATTERN.matcher(userId).matches()) {
            throw new CustomException("INVALID_USER_ID", "아이디는 영문과 숫자만 사용할 수 있어요.");
        }
        // 비밀번호: 8자 이상 + 영문 + 숫자 + 허용 특수문자, 그 외 문자 불가
        if (!PASSWORD_PATTERN.matcher(dto.getPwd()).matches()) {
            throw new CustomException("INVALID_PASSWORD",
                    "비밀번호는 8자 이상, 영문·숫자·특수문자(` ~ ! @ # $ % ^ & * | ' \" ; : ₩ \\ ?)를 모두 포함해야 합니다.");
        }
        Member member = new Member();
        member.setAuthority(Authority.ROLE_USER);
        member.setPwd(passwordEncoder.encode(dto.getPwd()));
        memberService.saveProfile(member, dto.getUserId(), dto.getNickname());
        return true;
    }

    // 로그인: 성공 → Access + Refresh 토큰 발급, Refresh는 DB 저장
    public TokenDto login(String userId, String pwd) {
        Member member = memberRepository.findByUserId(userId)
                .orElseThrow(this::loginFailed);
//        if (member.isWithdrawn()) {
//            throw new IllegalStateException("탈퇴 처리된 계정입니다.");
//        }
        // 소셜 회원은 일반 로그인 불가 (비밀번호가 아무도 모르는 랜덤 값이라 여기서 걸림)
        if (member.getPwd() == null || !passwordEncoder.matches(pwd, member.getPwd())) {   // 평문 vs 해시 비교
            throw loginFailed();
        }
        TokenDto tokenDto = tokenProvider.createToken(member.getUserId(), member.getAuthority());
        saveRefreshToken(member, tokenDto);   // 추가
        return tokenDto;
    }

    // 카카오 로그인: 인가 코드 → 카카오 사용자 확인 → 우리 JWT 발급
    public TokenDto kakaoLogin(String code) {
        String kakaoToken = kakaoOAuthService.getAccessToken(code);
        KakaoUserInfo info = kakaoOAuthService.getUserInfo(kakaoToken);
        return socialLogin(Provider.KAKAO, info.id(), info.nickname());
    }

    // 네이버 로그인: 네이버는 토큰을 받을 때 state 도 함께 보내야 함
    public TokenDto naverLogin(String code, String state) {
        String naverToken = naverOAuthService.getAccessToken(code, state);
        NaverUserInfo info = naverOAuthService.getUserInfo(naverToken);
        return socialLogin(Provider.NAVER, info.id(), info.nickname());
    }

    // 구글 로그인
    public TokenDto googleLogin(String code) {
        String googleToken = googleOAuthService.getAccessToken(code);
        GoogleUserInfo info = googleOAuthService.getUserInfo(googleToken);
        return socialLogin(Provider.GOOGLE, info.id(), info.name());
    }

    // 카카오·네이버·구글 공통: 처음이면 자동 가입, 이미 있으면 기존 회원 사용
    private TokenDto socialLogin(Provider provider, String providerId, String name) {
        Member member = memberRepository.findByProviderAndProviderId(provider, providerId)
                .orElseGet(() -> joinSocialMember(provider, providerId, name));

        // 여기부터는 일반 로그인과 같음 (같은 JWT 를 발급하므로 방장·채팅 인증도 그대로 동작)
        TokenDto tokenDto = tokenProvider.createToken(member.getUserId(), member.getAuthority());
        saveRefreshToken(member, tokenDto);
        return tokenDto;
    }

    // 처음 온 소셜 회원 가입
    private Member joinSocialMember(Provider provider, String providerId, String name) {
        Member member = new Member();
        member.setProvider(provider);
        member.setProviderId(providerId);
        member.setAuthority(Authority.ROLE_USER);
        // pwd 는 비울 수 없는 칸이라 아무도 모르는 랜덤 값을 암호화해서 저장
        member.setPwd(passwordEncoder.encode(UUID.randomUUID().toString()));
        memberService.saveProfile(member, socialUserId(provider), socialNickname(provider, name));
        return member;
    }

    // 소셜 회원 아이디: naver_a1b2c3d4e5f6 (소셜 회원 번호는 provider_id 에만 저장)
    // 일반 가입 아이디는 영문·숫자만 가능해서 _ 가 있는 소셜 아이디와 겹치지 않음
    private String socialUserId(Provider provider) {
        String random = UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        return provider.name().toLowerCase(Locale.ROOT) + "_" + random;
    }

    // 소셜 이름을 우리 닉네임 규칙(2~10자, 중복 불가)에 맞춤
    private String socialNickname(Provider provider, String name) {
        String base = name == null ? "" : name.replaceAll("[\\s\\p{Z}\\uFEFF]+", " ").strip();
        base = cut(base, NICKNAME_MAX);
        if (base.length() < 2) {
            base = switch (provider) {
                case KAKAO -> "카카오회원";
                case NAVER -> "네이버회원";
                case GOOGLE -> "구글회원";
                case LOCAL -> "회원";
            };
        }
        // 이미 있는 닉네임이면 뒤에 숫자를 붙임: 하영 → 하영2 → 하영3
        String nickname = base;
        for (int number = 2; memberRepository.existsByNickname(nickname); number++) {
            String suffix = String.valueOf(number);
            nickname = cut(base, NICKNAME_MAX - suffix.length()) + suffix;
        }
        return nickname;
    }

    // 최대 글자 수로 자르기 (이모지는 2칸을 쓰므로 반으로 잘리지 않게 함)
    private String cut(String text, int max) {
        if (text.length() <= max) {
            return text;
        }
        int end = Character.isHighSurrogate(text.charAt(max - 1)) ? max - 1 : max;
        return text.substring(0, end).strip();
    }

    // 재발급: Refresh 검증 → DB 값과 비교 → 새 토큰 쌍 발급 + DB 교체 (Rotation)
    // 재사용 감지 시 DB 토큰을 지우고 예외를 던지므로, 삭제가 롤백되지 않게 noRollbackFor 지정
    @Transactional(noRollbackFor = CustomException.class)
    public TokenDto reissue(String refreshToken) {
        // ① 서명·만료·종류(refresh) 검증
        if (!tokenProvider.validate(refreshToken, TokenProvider.REFRESH)) {
            throw invalidRefresh();
        }
        String userId = tokenProvider.getUserId(refreshToken);
        Member member = memberRepository.findByUserId(userId)
                .orElseThrow(this::invalidRefresh);

        // ② DB에 저장된 토큰 조회 (로그아웃·강제 만료됐다면 없음)
        RefreshToken saved = refreshTokenRepository.findByMember(member)
                .orElseThrow(this::invalidRefresh);

        // ③ 서명은 유효한데 DB 값과 다름 = 이미 교체된 옛 토큰 재사용 → 탈취로 판단
        if (!saved.getToken().equals(refreshToken)) {
            refreshTokenRepository.delete(saved);   // 공격자·사용자 모두 재로그인 필요
            log.warn("Refresh Token 재사용 감지 → DB 토큰 삭제: {}", userId);
            throw new CustomException(HttpStatus.UNAUTHORIZED, "REFRESH_REUSED",
                    "토큰 재사용이 감지되어 로그아웃되었습니다. 다시 로그인하세요.");
        }

        // ④ 새 토큰 쌍 발급 + DB 값 교체 → 방금 쓴 Refresh는 더 이상 사용할 수 없음
        TokenDto newToken = tokenProvider.createToken(member.getUserId(), member.getAuthority());
        saved.setToken(newToken.refreshToken());
        saved.setExpiresAt(toLocalDateTime(newToken.refreshTokenExpiresIn()));
        return newToken;   // 변경 감지(Dirty Checking)로 UPDATE
    }

    // 로그아웃: 내 Refresh Token 삭제 → 더 이상 재발급 불가
    public void logout(String userId) {
        memberRepository.findByUserId(userId)
                .ifPresent(refreshTokenRepository::deleteByMember);
    }

    // 관리자 강제 만료: 탈취 신고 시 해당 회원의 Refresh Token 삭제
    public void revoke(String userId) {
        refreshTokenRepository.deleteByMemberUserId(userId);
    }

    // 회원당 1개: 있으면 덮어쓰고, 없으면 새로 저장
    private void saveRefreshToken(Member member, TokenDto tokenDto) {
        RefreshToken refreshToken = refreshTokenRepository.findByMember(member)
                .orElseGet(() -> new RefreshToken(member));
        refreshToken.setToken(tokenDto.refreshToken());
        refreshToken.setExpiresAt(toLocalDateTime(tokenDto.refreshTokenExpiresIn()));
        refreshTokenRepository.save(refreshToken);
    }

    private LocalDateTime toLocalDateTime(long epochMillis) {
        return LocalDateTime.ofInstant(Instant.ofEpochMilli(epochMillis), ZoneId.systemDefault());
    }


    private CustomException loginFailed() {
        // 이메일/비밀번호 중 무엇이 틀렸는지 알려주지 않는 것이 보안상 안전
        return new CustomException(HttpStatus.UNAUTHORIZED, "LOGIN_FAILED", "아이디 또는 비밀번호가 올바르지 않습니다.");
    }

    private CustomException invalidRefresh() {
        return new CustomException(HttpStatus.UNAUTHORIZED, "INVALID_REFRESH", "Refresh Token이 유효하지 않습니다. 다시 로그인하세요.");
    }

    public boolean existsUserId(String userId) {
        return memberRepository.existsByUserId(userId);
    }

    public boolean existsNickname(String nickname) {
        return memberRepository.existsByNickname(nickname);
    }

    // 닉네임 최대 글자 수 (MemberService.saveProfile 과 같게 유지할 것)
    private static final int NICKNAME_MAX = 10;

    // 아이디 규칙: 영문·숫자만
    private static final java.util.regex.Pattern USER_ID_PATTERN =
            java.util.regex.Pattern.compile("^[A-Za-z0-9]+$");

    // 비밀번호 규칙
    // 허용 특수문자: ` ~ ! @ # $ % ^ & * | ' " ; : ₩(\u20A9) \ ? (프론트 Signup.js 와 같게 유지할 것)
    private static final java.util.regex.Pattern PASSWORD_PATTERN = java.util.regex.Pattern.compile(
            "^(?=.*[A-Za-z])(?=.*\\d)(?=.*[`~!@#$%^&*|'\";:\u20A9\\\\?])"
                    + "[A-Za-z\\d`~!@#$%^&*|'\";:\u20A9\\\\?]{8,}$");
}
