import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import AxiosApi from "./api/AxiosApi";
import App from "./App";

// CRA의 Jest는 react-router/dom 경로를 해석하지 못하므로 동일한 라우터의 기본 진입점을 사용한다.
jest.mock("react-router-dom", () => {
  global.TextEncoder = require("util").TextEncoder;
  return jest.requireActual("react-router");
});
jest.mock("./api/AxiosApi", () => ({
  accountInfo: jest.fn(),
  accountPhoto: jest.fn(),
  updateAccountInfo: jest.fn(),
  chatList: jest.fn(),
  chatCreate: jest.fn(),
}));
jest.mock("./api/AxiosInstance", () => ({
  getAccessToken: () => global.sessionStorage.getItem("accessToken"),
  clearAuth: () => global.sessionStorage.clear(),
}));
jest.mock("./chat/Chatting", () => () => null);

afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState({}, "", "/");
});

test("마이페이지에서 저장한 닉네임을 상단 메뉴에도 즉시 표시한다", async () => {
  window.history.replaceState({}, "", "/profile");
  sessionStorage.setItem("accessToken", "test-only");
  const member = { id: 1, userId: "reader", nickname: "독자" };
  AxiosApi.accountInfo.mockResolvedValueOnce({ data: member });
  AxiosApi.accountPhoto.mockResolvedValueOnce(null);
  AxiosApi.updateAccountInfo.mockResolvedValueOnce({
    data: { ...member, nickname: "명탐정" },
  });

  render(<App />);
  expect(await screen.findByText("독자님")).toBeInTheDocument();
  expect(screen.getByDisplayValue("reader")).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "정보 수정" }));
  fireEvent.change(screen.getByRole("textbox", { name: "닉네임" }), {
    target: { value: "명탐정" },
  });
  fireEvent.click(screen.getByRole("button", { name: "저장" }));

  expect(await screen.findByText("명탐정님")).toBeInTheDocument();
  expect(screen.getByDisplayValue("명탐정")).toBeDisabled();
  expect(AxiosApi.accountInfo).toHaveBeenCalledTimes(1);
  expect(AxiosApi.updateAccountInfo).toHaveBeenCalledWith({
    userId: "reader",
    nickname: "명탐정",
  });
});

const clickCreate = () => fireEvent.click(screen.getByLabelText("게임방 만들기"));
const roomInput = () => screen.queryByPlaceholderText("채팅방 이름을 입력하세요.");

async function renderMemberHome(rooms = []) {
  sessionStorage.setItem("accessToken", "test-only");
  AxiosApi.accountInfo.mockResolvedValueOnce({
    data: { id: 1, userId: "reader", nickname: "독자" },
  });
  AxiosApi.chatList.mockResolvedValueOnce({ data: rooms });
  const view = render(<App />);
  await screen.findByText("독자님");
  return view;
}

test("홈에 DB 인원수를 표시하고 입장과 퇴장을 새로고침 없이 반영한다", async () => {
  jest.useFakeTimers();
  try {
    const room = { roomId: "room-1", name: "탐정 모임", roomType: "GENERAL" };
    const { unmount } = await renderMemberHome([
      { ...room, participantCount: 1 },
      { ...room, roomId: "room-2", roomType: "AGENT", participantCount: 0 },
    ]);
    expect(screen.getAllByText(room.name)).toHaveLength(1);
    expect(await screen.findByText("1")).toBeInTheDocument();

    for (const participantCount of [2, 0]) {
      AxiosApi.chatList.mockResolvedValueOnce({ data: [{ ...room, participantCount }] });
      await act(async () => { jest.advanceTimersByTime(3000); });
      expect(screen.getByText(String(participantCount))).toBeInTheDocument();
    }

    unmount();
    jest.advanceTimersByTime(3000);
    expect(AxiosApi.chatList).toHaveBeenCalledTimes(3);
  } finally {
    jest.useRealTimers();
  }
});

test("비회원은 방 생성 버튼을 누르는 즉시 로그인 안내만 본다", () => {
  const notify = jest.spyOn(window, "alert").mockImplementation(() => {});
  render(<App />);
  expect(notify).not.toHaveBeenCalled();
  clickCreate();

  expect(notify).toHaveBeenCalledTimes(1);
  expect(notify).toHaveBeenCalledWith("로그인이 필요합니다");
  expect(roomInput()).not.toBeInTheDocument();
  expect(AxiosApi.chatList).not.toHaveBeenCalled();
  expect(AxiosApi.chatCreate).not.toHaveBeenCalled();
  expect(window.location.pathname).toBe("/");
});

test("로그인하면 방을 만들고 생성된 일반 채팅방으로 이동한다", async () => {
  AxiosApi.chatCreate.mockResolvedValueOnce({ data: [
    { roomId: "agent-1", roomType: "AGENT" },
    { roomId: "room-1", roomType: "GENERAL" },
  ] });
  await renderMemberHome();
  clickCreate();
  fireEvent.change(roomInput(), { target: { value: " 탐정 모임 " } });
  fireEvent.click(screen.getByText("생성하기"));

  await waitFor(() => expect(window.location.pathname).toBe("/room/room-1"));
  expect(AxiosApi.chatCreate).toHaveBeenCalledWith({ name: "탐정 모임" });
});

test("방 생성창을 연 뒤 현재 탭의 로그인이 만료되면 창을 닫고 생성을 차단한다", async () => {
  const notify = jest.spyOn(window, "alert").mockImplementation(() => {});
  await renderMemberHome();
  clickCreate();
  expect(roomInput()).toBeInTheDocument();
  sessionStorage.removeItem("accessToken");
  fireEvent(window, new Event("authChanged"));

  expect(roomInput()).not.toBeInTheDocument();
  clickCreate();
  expect(notify).toHaveBeenCalledWith("로그인이 필요합니다");
  expect(AxiosApi.chatCreate).not.toHaveBeenCalled();
});
