import React, { useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AxiosApi from "../api/AxiosApi";
import { saveAuth } from "../api/AxiosInstance";
import { SOCIALS, checkState } from "../utils/socialLogin";

// 소셜 로그인을 마치면 /oauth/kakao?code=...&state=... 로 돌아오는 화면
export default function SocialCallback({ provider }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const called = useRef(false); // 인가 코드는 1회용 → StrictMode 두 번 실행 방지
  const { name } = SOCIALS[provider];

  useEffect(() => {
    if (called.current) return;
    called.current = true;

    const fail = (message) => {
      alert(message);
      navigate("/login", { replace: true });
    };

    const login = async () => {
      const code = searchParams.get("code");
      const state = searchParams.get("state");

      // 내가 시작한 로그인이 맞는지 먼저 확인
      if (!checkState(provider, state)) {
        fail(`${name} 로그인 정보가 맞지 않아요. 다시 시도해 주세요.`);
        return;
      }
      // 동의 화면에서 취소하면 code 가 없음
      if (!code) {
        fail(`${name} 로그인이 취소되었어요.`);
        return;
      }

      try {
        const { data } = await AxiosApi.socialLogin(provider, { code, state });
        saveAuth(data); // 일반 로그인과 같은 방법으로 우리 JWT 저장
        navigate("/", { replace: true }); // 메인의 Layout 이 회원 정보를 불러옴
      } catch (error) {
        fail(error.response?.data?.message ?? `${name} 로그인에 실패했어요.`);
      }
    };

    login();
  }, [provider, name, navigate, searchParams]);

  return (
    <p role="status" style={{ textAlign: "center", marginTop: 100 }}>
      {name} 로그인 중...
    </p>
  );
}
