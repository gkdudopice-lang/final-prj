package com.example.backend.config;

import com.example.backend.security.JwtFilter;
import com.example.backend.security.TokenProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {
    private final TokenProvider tokenProvider;

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .cors(Customizer.withDefaults())
                // ⭐ 삭제: 첫 번째 authorizeHttpRequests(.anyRequest().permitAll()) 블록 전체
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(e -> e
                        .authenticationEntryPoint((req, res, ex) -> res.sendError(401, "인증 필요"))
                        .accessDeniedHandler((req, res, ex) -> res.sendError(403, "권한 없음")))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers("/error").permitAll()
                        // 채팅 WebSocket: 인증은 WebSocketAuthInterceptor에서 토큰으로 처리
                        .requestMatchers("/ws", "/ws/**").permitAll()
                        .requestMatchers("/auth/logout").authenticated()    // * 먼저
                        .requestMatchers("/auth/mypage", "/auth/mypage/**").authenticated()
                        .requestMatchers("/auth/**").permitAll()            // reissue 포함
                        .requestMatchers("/swagger-ui.html", "/swagger-ui/**", "/v3/api-docs/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/board/**", "/comment/**").permitAll()
                        .requestMatchers("/admin/**").hasRole("ADMIN") // * 추가
                        .requestMatchers("/ws").permitAll()
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers("/error").permitAll()
                        .requestMatchers(HttpMethod.GET, "/notices", "/notices/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/notices").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/notices/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/notices/**").hasRole("ADMIN")


                        // 로그인 및 인증
                        .requestMatchers("/auth/logout").authenticated()
                        .requestMatchers("/auth/mypage").authenticated()

                        // 커뮤니티: 조회는 전체 공개
                        .requestMatchers(
                                HttpMethod.GET,
                                "/community",
                                "/community/**"
                        ).permitAll()

                        // 시나리오 관리자 기능: 관리자만
                        .requestMatchers(
                                "/scenarios/admin",
                                "/scenarios/admin/**"
                        ).hasRole("ADMIN")

                        // 나머지는 로그인 필요
                        .anyRequest().authenticated()
                )

                .addFilterBefore(new JwtFilter(tokenProvider), UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration c = new CorsConfiguration();
        c.setAllowedOriginPatterns(List.of("http://localhost:3000", "http://localhost:5173"));
        c.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        c.setAllowedHeaders(List.of("*"));
        c.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", c);
        return source;
    }

    @Bean
    public PasswordEncoder passwordEncoder() { return new BCryptPasswordEncoder(); }
}
