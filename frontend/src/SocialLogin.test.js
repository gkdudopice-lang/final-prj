import React, { StrictMode } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import App from "./App";
import AxiosApi from "./api/AxiosApi";
import { SOCIALS, createLoginUrl } from "./utils/socialLogin";
import { ThemeProvider } from "./context/ThemeContext";

// CRA의 Jest는 react-router/dom 과 axios 를 읽지 못해서 App.test.js 처럼 바꿔 준다.
jest.mock("react-router-dom", () => {
  global.TextEncoder = require("util").TextEncoder;
  return jest.requireActual("react-router");
});
jest.mock("./api/AxiosApi", () => ({
  accountInfo: jest.fn(),
  accountPhoto: jest.fn(),
  chatList: jest.fn(),
  communityList: jest.fn(),
  noticeList: jest.fn(),
  socialLogin: jest.fn(),
}));
jest.mock("./api/AxiosInstance", () => ({
  getAccessToken: () => global.sessionStorage.getItem("accessToken"),
  saveAuth: (data) => global.sessionStorage.setItem("accessToken", data.accessToken),
  clearAuth: () => global.sessionStorage.clear(),
}));
jest.mock("./chat/Chatting", () => () => null);

const open = (path) => {
  window.history.pushState({}, "", path);
  render(
    <StrictMode>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </StrictMode>,
  );
};

let notify;
beforeEach(() => {
  for (const provider of Object.keys(SOCIALS)) {
    SOCIALS[provider].redirectUri = `http://localhost:3000/oauth/${provider}`;
  }
  sessionStorage.clear();
  notify = jest.spyOn(window, "alert").mockImplementation(() => {});
  // 테스트용 브라우저에는 랜덤 값 기능이 없어서 Node 것을 사용
  Object.defineProperty(window, "crypto", {
    configurable: true,
    value: require("crypto").webcrypto,
  });
  AxiosApi.chatList.mockResolvedValue({ data: [] });
  AxiosApi.communityList.mockResolvedValue({ data: [] });
  AxiosApi.noticeList.mockResolvedValue({ data: [] });
  AxiosApi.accountPhoto.mockResolvedValue(null);
  AxiosApi.accountInfo.mockResolvedValue({
    data: { id: 1, userId: "naver_a1b2c3d4e5f6", nickname: "하영", authority: "ROLE_USER" },
  });
  AxiosApi.socialLogin.mockResolvedValue({
    data: { accessToken: "access", refreshToken: "refresh", accessTokenExpiresIn: 600000 },
  });
});
afterEach(() => jest.restoreAllMocks());

test("로그인 화면에 소셜 버튼 3개가 보인다", () => {
  open("/login");
  for (const name of ["카카오", "네이버", "구글"]) {
    expect(screen.getByRole("button", { name: `${name} 로그인` })).toBeInTheDocument();
  }
});

test.each(Object.keys(SOCIALS))("%s: state 가 맞으면 한 번만 로그인하고 메인으로 간다", async (provider) => {
  const url = new URL(createLoginUrl(provider));
  const state = url.searchParams.get("state");
  expect(url.searchParams.get("redirect_uri")).toBe(`http://localhost:3000/oauth/${provider}`);

  open(`/oauth/${provider}?code=abc&state=${state}`);
  await waitFor(() => expect(window.location.pathname).toBe("/"));
  expect(AxiosApi.socialLogin).toHaveBeenCalledTimes(1);
  expect(AxiosApi.socialLogin).toHaveBeenCalledWith(provider, { code: "abc", state });
  expect(sessionStorage.getItem("accessToken")).toBe("access");
  await waitFor(() => expect(AxiosApi.accountInfo).toHaveBeenCalled());
});

test("state 가 다르면 서버에 보내지 않고 로그인 화면으로 돌아간다", async () => {
  createLoginUrl("naver");
  open("/oauth/naver?code=abc&state=wrong");
  await waitFor(() => expect(window.location.pathname).toBe("/login"));
  expect(AxiosApi.socialLogin).not.toHaveBeenCalled();
  expect(notify).toHaveBeenCalledTimes(1);
});

test("동의 화면에서 취소하면 로그인 화면으로 돌아간다", async () => {
  const state = new URL(createLoginUrl("kakao")).searchParams.get("state");
  open(`/oauth/kakao?error=access_denied&state=${state}`);
  await waitFor(() => expect(window.location.pathname).toBe("/login"));
  expect(notify).toHaveBeenCalledWith("카카오 로그인이 취소되었어요.");
  expect(AxiosApi.socialLogin).not.toHaveBeenCalled();
});
