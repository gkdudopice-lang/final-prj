import React, { useState, useEffect } from "react";
import styled from "styled-components";
import { Link, Outlet, useNavigate } from "react-router-dom";
import { getMyPage, logout } from "../api/AxiosApi";
import { clearAuth } from "../api/AxiosInstance";

/* ==============================
   공통 스타일
   ============================== */

const Container = styled.div`
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: var(--bg);
  color: var(--text);
`;

const Header = styled.header`
  width: 100%;
  min-height: 80px;
  padding: 0 40px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  background-color: var(--surface);
  border-bottom: 1px solid var(--border);
`;

const Logo = styled(Link)`
  width: 125px;
  height: 40px;
  flex-shrink: 0;
  background-color: white;
`;

const SearchBox = styled.form`
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  max-width: 400px;
`;

const SearchInput = styled.input`
  width: 100%;
  height: 38px;
  padding: 0 12px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background-color: var(--bg);
  color: var(--text);

  &::placeholder {
    color: var(--text-3);
  }
`;

const SearchButton = styled.button`
  width: 40px;
  height: 38px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background-color: white;
  color: #242820;
  font-size: 20px;
`;

const Menu = styled.nav`
  display: flex;
  align-items: center;
  gap: 20px;
  white-space: nowrap;
`;

const MenuLink = styled(Link)`
  color: var(--text);
  font-size: 14px;
`;

const MenuButton = styled.button`
  padding: 0;
  border: none;
  background: none;
  color: var(--text);
  font-size: 14px;
`;

const ThemeButton = styled.button`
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
`;

const Footer = styled.footer`
  width: 100%;
  min-height: 110px;
  padding: 24px 40px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 8px;
  background-color: var(--surface);
  border-top: 1px solid var(--border);
  color: var(--text-2);
  font-size: 13px;
`;

/* ==============================
   Layout
   ============================== */

export default function Layout() {
  const navigate = useNavigate();

  const [searchKeyword, setSearchKeyword] = useState("");

  // 1. 로그인 상태 및 사용자 아이디 상태 관리
  const [isLogIn, setIsLogIn] = useState(false);
  const [nickname, setNickname] = useState("");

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

  // 로그인한 사용자 정보 조회
  useEffect(() => {
    const loadUserInfo = async () => {
      const accessToken = localStorage.getItem("accessToken");

      if (!accessToken) {
        setIsLogIn(false);
        setNickname("");
        return;
      }

      try {
        const res = await getMyPage();

        setIsLogIn(true);
        setNickname(res.data.nickname);
      } catch (error) {
        clearAuth();
        setIsLogIn(false);
        setNickname("");
      }
    };

    // 처음 Layout 진입 시 사용자 정보 조회
    loadUserInfo();

    // 로그인 상태 변경 이벤트 감지
    window.addEventListener("authChanged", loadUserInfo);

    return () => {
      window.removeEventListener("authChanged", loadUserInfo);
    };
  }, []);

  // 로그아웃
  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("로그아웃 요청 실패:", error);
    } finally {
      clearAuth();
      setIsLogIn(false);
      setNickname("");
      navigate("/");
    }
  };

  // 6. 검색 처리
  const handleSearchSubmit = (e) => {
    e.preventDefault();

    if (!searchKeyword.trim()) {
      alert("검색어를 입력해주세요.");
      return;
    }

    navigate("/rooms", {
      state: { searchTerm: searchKeyword },
    });

    setSearchKeyword("");
  };

  return (
    <Container>
      <Header>
        <Logo to="/" />

        <SearchBox onSubmit={handleSearchSubmit}>
          <SearchInput
            type="text"
            placeholder="검색어를 입력하세요."
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
          />
          <SearchButton type="submit">⌕</SearchButton>
        </SearchBox>

        <Menu>
          {isLogIn ? (
            <>
              <span>{nickname}님</span>
              <MenuButton type="button" onClick={handleLogout}>
                로그아웃
              </MenuButton>
            </>
          ) : (
            <>
              <MenuLink to="/login">로그인</MenuLink>
              <MenuLink to="/signup">회원가입</MenuLink>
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
        <Outlet />
      </Main>

      <Footer>
        <div>회사명 | 주식회사 래그플레이 (RAG PLAY)</div>
        <div>대표자 | 김민준</div>
        <div>문의전화 | 02-555-8271</div>
        <div>주소 | 서울특별시 강남구 테헤란로 152, 8층</div>
        <div>Copyright © RAG PLAY. All rights reserved.</div>
      </Footer>
    </Container>
  );
}
