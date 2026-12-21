package com.example.backend.security;

import com.example.backend.exception.CustomException;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

// 현재 로그인한 사용자 꺼내기
public final class SecurityUtil {
    private SecurityUtil() {}

    // 현재 로그인한 회원의 아이디 (JWT sub = member.userId)
    // 아이디는 마이페이지에서 바꿀 수 없으므로 토큰의 주체가 항상 같은 회원을 가리킨다.
    public static String currentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        // permitAll 경로에서는 "anonymousUser"가 들어 있으므로 함께 걸러냄
        if (auth == null || !auth.isAuthenticated() || auth instanceof AnonymousAuthenticationToken) {
            throw new CustomException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "로그인이 필요합니다.");
        }
        return auth.getName();
    }
}
