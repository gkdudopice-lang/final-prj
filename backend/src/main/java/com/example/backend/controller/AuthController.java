package com.example.backend.controller;
import com.example.backend.dto.*;
import com.example.backend.security.SecurityUtil;
import com.example.backend.service.AuthService;
import com.example.backend.service.MemberService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.http.ResponseEntity;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@Slf4j
@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final MemberService memberService;

    // 아이디 중복 확인
    @GetMapping("/exists/id/{userId}")
    public boolean existsUserId(@PathVariable String userId) {
        return authService.existsUserId(userId);
    }

    @GetMapping("/exists/nickname/{nickname}")
    public boolean existsNickname(@PathVariable String nickname) {
        return authService.existsNickname(nickname);
    }

    // 회원가입
    @PostMapping("/signup")
    public ResponseEntity<Boolean> signUp(@RequestBody SignUpReqDto dto) {
        return ResponseEntity.ok(authService.signUp(dto));
    }

    // 마이페이지 회원 정보 조회
    @GetMapping("/mypage")
    public ResponseEntity<MemberResDto> getMyPage() {
        return ResponseEntity.ok(memberService.getMemberInfo());
    }

    @GetMapping("/mypage/photo")
    public ResponseEntity<byte[]> getMyPhoto() {
        return memberService.getPhoto()
                .map(photo -> ResponseEntity.ok().cacheControl(CacheControl.noStore())
                        .contentType(MediaType.IMAGE_PNG).body(photo))
                .orElseGet(() -> ResponseEntity.noContent().cacheControl(CacheControl.noStore()).build());
    }

    @PutMapping(value = "/mypage", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<MemberResDto> updateMyPage(@RequestBody UpdateProfileReqDto dto) {
        return ResponseEntity.ok(memberService.updateMemberInfo(dto, null, false));
    }

    @PutMapping(value = "/mypage", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<MemberResDto> updateMyPageWithPhoto(
            @RequestParam String userId, @RequestParam String nickname,
            @RequestParam(required = false) MultipartFile photo,
            @RequestParam(defaultValue = "false") boolean removePhoto) {
        return ResponseEntity.ok(memberService.updateMemberInfo(
                new UpdateProfileReqDto(userId, nickname), photo, removePhoto));
    }

    // 로그인
    @PostMapping("/login")
    public ResponseEntity<TokenDto> login(
            @RequestBody LoginReqDto dto) {
        return ResponseEntity.ok(authService.login(dto.getUserId(), dto.getPwd()));
    }
    // 재발급
    @PostMapping("/reissue")
    public ResponseEntity<TokenDto> reissue(@RequestBody ReissueReqDto  dto) {
        return ResponseEntity.ok(authService.reissue(dto.refreshToken()));
    }
    // 로그아웃
    @PostMapping("/logout")
    public ResponseEntity<Void> logout() {
        authService.logout(SecurityUtil.currentMemberId());
        return ResponseEntity.noContent().build();
    }
//    // 카카오 로그인: 인가 코드 -> 우리 서비스 토큰 발행
//    @PostMapping("/kakao")
//    public ResponseEntity<TokenDto> kakaoLogin(@RequestBody KakaoLoginReqDto dto){
//        return ResponseEntity.ok(authService.kakaoLogin(dto.code()));
//    }
//    // 네이버 로그인: 인가 코드 → 우리 서비스 토큰 발행
//    @PostMapping("/naver")
//    public ResponseEntity<TokenDto> naverLogin(
//            @RequestBody NaverLoginReqDto dto) {
//
//        return ResponseEntity.ok(
//                authService.naverLogin(dto.getCode(), dto.getState())
//        );
//    }
//
//    // 구글 로그인: 인가 코드 → 우리 서비스 토큰 발행
//    @PostMapping("/google")
//    public ResponseEntity<TokenDto> googleLogin(
//            @RequestBody GoogleLoginReqDto dto) {
//
//        return ResponseEntity.ok(
//                authService.googleLogin(dto.getCode())
//        );
//    }
//

}
