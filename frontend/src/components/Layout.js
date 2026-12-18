import React, { useCallback, useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { Link, Outlet, useNavigate } from "react-router-dom";
import { clearAuth, getAccessToken } from "../api/AxiosInstance";
import AxiosApi from "../api/AxiosApi";
import LogoImg from "../img/Logo.png";
import { useTheme } from "../context/ThemeContext";

/* ==============================
   공통 스타일
   ============================== */

const Container = styled.div`
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: var(--bg);
  color: var(--text);
  font-family: "Noto Serif KR", "Batang", serif;
`;

const Header = styled.header`
  width: 100%;
  height: 100px;
  padding: 0 40px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  background-color: var(--surface);
  border-bottom: 1px solid var(--border);

  @media (max-width: 650px) {
    height: 66px;
    padding: 0 clamp(10px, 3.5vw, 16px);
    gap: 8px;
  }
`;

const Logo = styled(Link)`
  width: 80px;
  height: 80px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;

  background-image: url(${LogoImg});
  background-repeat: no-repeat;
  background-position: center;
  background-size: contain;

  @media (max-width: 650px) {
    width: 50px;
    height: 50px;
  }
`;

const Menu = styled.nav`
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 20px;
  font-size: 14px;
  white-space: nowrap;

  > span {
    font-size: 16px;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  @media (max-width: 650px) {
    gap: clamp(8px, 2.6vw, 16px);
    font-size: 12px;

    > span {
      font-size: inherit;
    }
  }
`;

const MenuLink = styled(Link)`
  color: var(--text);
`;

const MenuButton = styled.button`
  padding: 0;
  border: none;
  background: none;
  color: var(--text);
`;

const ThemeButton = styled.button`
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border: 1px solid var(--border);
  border-radius: 50%;
  background-color: var(--bg);
  color: var(--text);
  font-size: 18px;
`;

const Main = styled.main`
  flex: 1;
  width: 100%;
  padding: 30px 40px;

  @media (max-width: 939px) {
    padding: 16px;
  }

  @media (max-width: 650px) {
    padding: 10px;
  }
`;

const Footer = styled.footer`
  width: 100%;
  min-height: 90px;
  padding: 24px 40px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 8px;
  background-color: var(--surface);
  border-top: 1px solid var(--border);
  color: var(--text-2);
  font-size: 12px;
  align-items: center;
  text-align: center;
`;

/* ==============================
   Layout
   ============================== */

export default function Layout() {
  const navigate = useNavigate();

  // 헤더, 마이페이지, 채팅방이 같은 회원 정보를 사용한다.
  const [account, setAccount] = useState({ status: "loading" });
  const requestId = useRef(0);
  const { theme, toggleTheme } = useTheme();
  // 1. 로그인 상태 및 사용자 아이디 상태 관리

  const [nickname, setNickname] = useState("");
  const [authority, setAuthority] = useState(null);

  // 2. 테마 상태 관리
  const [theme, setTheme] = useState("dark");

  // 3. 테마 적용
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  // 4. 테마 변경
  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  const loadUserInfo = useCallback(async () => {
    const current = ++requestId.current;
    if (!getAccessToken()) {
      setAccount({ status: "guest" });
      return;
    }
    setAccount({ status: "loading" });
    try {
      const { data } = await AxiosApi.accountInfo();
      if (current === requestId.current) {
        setAccount({ status: "ready", profile: data });
      }
    } catch (error) {
      if (current !== requestId.current) return;
      if ([401, 403].includes(error.response?.status)) {
  // 로그인한 사용자 정보 조회
  useEffect(() => {
    const loadUserInfo = async () => {
      const accessToken = localStorage.getItem("accessToken");

      if (!accessToken) {
        setIsLogIn(false);
        setNickname("");
        setAuthority(null);
        return;
      }

      try {
        const res = await AxiosApi.accountInfo();

        setIsLogIn(true);
        setNickname(res.data.nickname);
        // 서버 응답에 권한이 있으면 우선 사용
        // 없으면 로그인 시 저장한 권한 사용
        const userAuthority =
          res.data.authority || localStorage.getItem("authority");

        setAuthority(userAuthority);
      } catch (error) {
        clearAuth();
        setAccount({ status: "guest" });
      } else {
        setAccount({ status: "error" });
        localStorage.removeItem("authority");

        setIsLogIn(false);
        setNickname("");
        setAuthority(null);
      }
    }
  }, []);

  useEffect(() => {
    loadUserInfo();
    const onStorage = (event) => {
      if (event.key === "profileChangedAt" && getAccessToken()) {
        loadUserInfo();
      }
    };
    window.addEventListener("authChanged", loadUserInfo);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("authChanged", loadUserInfo);
      window.removeEventListener("storage", onStorage);
    };
  }, [loadUserInfo]);

  const saveProfile = async (changes) => {
    const current = ++requestId.current;
    const { data } = await AxiosApi.updateAccountInfo(changes);
    if (current === requestId.current) {
      setAccount({ status: "ready", profile: data });
      localStorage.setItem("profileChangedAt", String(Date.now()));
    }
  };

  // 로그아웃
  const handleLogout = async () => {
    try {
      await AxiosApi.memberLogout();
    } catch (error) {
      console.error("로그아웃 요청 실패:", error);
    } finally {
      clearAuth();
      requestId.current++;
      setAccount({ status: "guest" });

      alert("로그아웃 되었습니다.");
      localStorage.removeItem("authority");
      setIsLogIn(false);
      setNickname("");
      setAuthority(null);
      navigate("/");
    }
  };

  return (
    <Container>
      <Header>
        <Logo to="/" aria-label="RAG PLAY 홈으로 이동" />{" "}
        <Menu>
          {account.profile ? (
            <>
              <span>{account.profile.nickname}님</span>
              <MenuButton type="button" onClick={handleLogout}>
                로그아웃
              </MenuButton>
            </>
          ) : (
            <>
              <MenuLink to="/login">로그인</MenuLink>
              <MenuLink to="/terms">회원가입</MenuLink>
            </>
          )}

          <MenuLink to="/profile">MY PAGE</MenuLink>

          <ThemeButton
            type="button"
            onClick={toggleTheme}
            aria-label="테마 변경"
          >
            {theme === "dark" ? "🌙" : "☀️"}
          </ThemeButton>
        </Menu>
      </Header>

      <Main>
        <Outlet context={{ authority }} />
        <Outlet context={{ ...account, saveProfile, reload: loadUserInfo }} />
      </Main>

      <Footer>
        <div>
          회사명 | 주식회사 래그플레이 (RAG PLAY) &nbsp; 대표자 | 김민준 &nbsp;
          문의전화 | 02-555-8271 &nbsp; 주소 | 서울특별시 강남구 테헤란로 152,
          8층 &nbsp; Copyright © RAG PLAY. All rights reserved.
        </div>
      </Footer>
    </Container>
  );
}
