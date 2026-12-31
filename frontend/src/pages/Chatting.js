import React, { useEffect, useRef, useState, useCallback } from "react";
import { useParams, useNavigate, useOutletContext } from "react-router-dom";
import styled from "styled-components";
import AxiosApi from "../api/AxiosApi";
import { WS_URL, getAccessToken } from "../api/AxiosInstance";

import PageShell from "../components/pagedesign/PageShell";
import Panel from "../components/pagedesign/Panel";
import Divider from "../components/pagedesign/Divider";
import ChatInput from "../components/ChatInput";
import Btn from "../components/Btn";
import { HomeIcon } from "./Home";

/* ==============================
   디자인 (홈 화면과 같은 테마 변수 사용)
============================== */

/* 홈 화면처럼 창이 좁아져도 패널이 아래로 내려가지 않고 3열 그대로 유지
   (창이 1100px 보다 좁으면 가로 스크롤) */
const MIN_LAYOUT_WIDTH = "1100px";

const Container = styled.div`
  width: 100%;
  min-height: 100%;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 10px;
  overflow-x: auto;
  color: var(--text);
  > * {
    min-width: ${MIN_LAYOUT_WIDTH};
  }
`;

const Header = styled(Panel)`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 22px 64px;

  /* 모서리 장식 래퍼가 flex 항목으로 잡혀 제목을 밀어내지 않도록 */
  & > div:first-child {
    display: contents;
  }
`;

/* 제목 영역은 남는 너비를 모두 쓰고, 버튼은 오른쪽에 고정 */
const HeaderText = styled.div`
  flex: 1;
  min-width: 0;
`;

const Title = styled.h2`
  margin: 0 0 8px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--text);
  font-size: clamp(24px, 2.1vw, 32px);
  font-weight: 700;
  letter-spacing: -0.8px;
  text-shadow: 0 2px 3px var(--shadow);
`;

/* 방 ID와 연결 상태: 좁아지면 연결 상태가 통째로 다음 줄로 */
const RoomInfo = styled.p`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 12px;
  margin: 0;
  color: var(--text-2);
  font-size: 13px;

  > span:first-child {
    overflow-wrap: anywhere;
  }
`;

const ExitButton = styled.button`
  flex-shrink: 0;
  white-space: nowrap;
  padding: 10px 20px;
  border: 1px solid var(--danger);
  border-radius: 6px;
  background: color-mix(in srgb, var(--danger) 18%, var(--surface));
  color: var(--text);
  font-weight: 600;
  box-shadow: inset 0 0 0 2px var(--bg);
  transition: filter 0.2s ease;

  &:hover {
    filter: brightness(1.15);
  }
`;

const LeaveButton = styled(ExitButton)`
  border-color: var(--border-strong);
  background: var(--surface-2);
`;

/*
  - 왼쪽 열: 제목("참가자 목록" + 인원 배지)이 다 들어가는 너비(max-content)보다 좁아지지 않음
  - 가운데/오른쪽: 남은 너비를 1.5 : 1.5로 나눔
  - 높이: 창 높이에 맞춤 (상단 메뉴 80 + 본문 여백 60 + 방 헤더 등 ≈ 290px 제외)
  - 창이 좁아져도 줄바꿈하지 않음 (홈 화면과 동일). 각 패널 안쪽만 세로 스크롤
*/
const ChatGrid = styled.div`
  display: grid;
  grid-template-columns:
    minmax(max-content, 0.8fr)
    minmax(280px, 1.5fr)
    minmax(280px, 1.5fr);
  grid-template-rows: minmax(0, 1fr);
  gap: 14px;
  height: max(460px, calc(100vh - 290px));
  height: max(460px, calc(100dvh - 290px));
`;

const ChatPanel = styled(Panel)`
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding: 26px 20px 20px;
  overflow: hidden;
`;

const PanelHeader = styled.div`
  position: relative;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 12px;
  /* 좌우 모두 모서리 장식(48px)과 겹치지 않도록 여백 확보 */
  padding: 0 30px 22px;
  background: linear-gradient(
      90deg,
      transparent,
      var(--border-strong),
      var(--text-2),
      var(--border-strong),
      transparent
    )
    center bottom / 100% 1px no-repeat;

  h3 {
    margin: 0;
    color: var(--text);
    font-size: clamp(20px, 1.6vw, 26px);
    font-weight: 700;
    letter-spacing: -0.6px;
    white-space: nowrap;
    text-shadow: 0 2px 3px var(--shadow);
  }

  .home-icon {
    flex-shrink: 0;
    color: var(--text);
    filter: drop-shadow(0 2px 2px var(--shadow));
  }

  .home-icon-image {
    display: block;
    width: 100%;
    height: 100%;
    background-color: currentColor;
    mask-size: contain;
    mask-position: center;
    mask-repeat: no-repeat;
  }
`;

const DividerWrap = styled.div`
  position: absolute;
  left: 50%;
  bottom: 0;
  width: 120px;
  height: 28px;
  transform: translate(-50%, 50%);
  pointer-events: none;
`;

const Content = styled.div`
  flex: 1;
  min-height: 0;
  padding: 24px 6px 12px;
  overflow-y: auto;
  overscroll-behavior: contain;
`;

/* 채팅 목록 + "새 메시지" 버튼을 겹쳐 놓기 위한 영역 */
const ChatScrollArea = styled.div`
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
`;

/* 위로 올려 읽는 중에 새 메시지가 오면 아래에 뜨는 버튼 */
const NewMessageButton = styled.button`
  position: absolute;
  left: 50%;
  bottom: 12px;
  transform: translateX(-50%);
  z-index: 2;
  padding: 6px 14px;
  border: 1px solid var(--border-strong);
  border-radius: 999px;
  background: var(--surface-2);
  color: var(--text);
  font-size: 13px;
  font-weight: 700;
  white-space: nowrap;
  box-shadow: 0 4px 12px var(--shadow);
  cursor: pointer;

  &:hover {
    filter: brightness(1.15);
  }
`;

const MessageRow = styled.div`
  display: flex;
  width: 100%;
  justify-content: ${({ $isMine, $isSystem }) =>
    $isSystem ? "center" : $isMine ? "flex-end" : "flex-start"};
  margin-bottom: 12px;
`;

const Message = styled.div`
  width: fit-content;
  max-width: 85%;
  padding: 11px 15px;
  border: 1px solid
    ${({ $isMine }) => ($isMine ? "var(--primary)" : "var(--border-soft)")};
  border-radius: 10px;

  background: ${({ $isMine, $isSystem }) =>
    $isSystem
      ? "transparent"
      : $isMine
        ? "var(--primary)"
        : "var(--surface-2)"};

  color: var(--text);
  line-height: 1.55;
  overflow-wrap: anywhere;

  box-shadow: 0 2px 4px var(--shadow);

  strong {
    display: block;
    margin-bottom: 4px;
    color: var(--text-2);
    font-size: 12px;
    font-weight: 700;
  }

  > div {
    white-space: pre-wrap;
  }
`;

/* 공통 ChatInput 은 그대로 두고, 채팅방 패널 안에서만 모양·크기를 맞춘다 */
const ChatInputArea = styled.div`
  flex-shrink: 0;
  padding-top: 14px;
  border-top: 1px solid var(--border-soft);

  /* 패널 안이라 ChatInput 의 카드 배경·테두리는 빼서 박스 안의 박스가 되지 않게 */
  form {
    align-items: center;
    padding: 0;
    border: none;
    border-radius: 0;
    background: transparent;
  }

  /* 입력창·전송 버튼 높이 48px */
  textarea {
    height: 48px;
    min-height: 48px;
    padding: 12px 14px;
    line-height: 1.5;
  }

  button {
    height: 48px;
    padding: 0 20px;
    white-space: nowrap;
  }

  /* 방장이 아닐 때: 전송 버튼을 숨기고 입력창이 그 자리까지 채움 */
  ${({ $hideSend }) =>
    $hideSend &&
    `
    button {
      display: none;
    }
  `}
`;

const Participant = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  padding: 12px 14px;
  margin-bottom: 8px;
  border: 1px solid var(--border-strong);
  border-radius: 4px;
  background:
    var(--texture),
    linear-gradient(110deg, var(--surface-2), var(--surface), var(--bg));
  box-shadow:
    inset 0 0 0 2px var(--bg),
    0 2px 5px var(--shadow);
  color: var(--text);
  font-weight: 600;
  opacity: ${({ $joined }) => ($joined ? 1 : 0.6)};

  /* 접속 상태 점 */
  &::before {
    content: "";
    flex-shrink: 0;
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: ${({ $joined }) =>
      $joined ? "var(--success)" : "var(--text-3)"};
    box-shadow: ${({ $joined }) =>
      $joined ? "0 0 6px var(--success)" : "none"};
  }
`;

/* 아이디가 길면 말줄임 (마우스를 올리면 전체 표시) */
const ParticipantName = styled.span`
  flex: 1;
  /* width: 0 → 긴 아이디가 열 너비를 늘리지 않음 (열 최소 너비 = 제목 너비) */
  width: 0;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
`;

const ParticipantStatus = styled.span`
  flex-shrink: 0;
  padding: 2px 8px;
  border: 1px solid
    ${({ $joined }) => ($joined ? "var(--success)" : "var(--border-soft)")};
  border-radius: 999px;
  color: ${({ $joined }) => ($joined ? "var(--success)" : "var(--text-3)")};
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
`;

const EmptyText = styled.p`
  margin: 18px 0 0;
  color: var(--text-2);
  text-align: center;
  line-height: 1.6;
`;

/* 패널 제목 옆 인원 수 배지 */
const CountBadge = styled.span`
  flex-shrink: 0;
  min-width: 28px;
  padding: 2px 9px;
  border: 1px solid var(--border-strong);
  border-radius: 999px;
  background: var(--surface-2);
  color: var(--text-2);
  font-size: 14px;
  font-weight: 700;
  text-align: center;
  font-variant-numeric: tabular-nums;
`;

/* 힌트·정답 버튼: AI Agent 제목 줄 오른쪽 끝 (공통 Btn 사용)
   - 제목 줄 높이가 바뀌지 않도록 absolute 배치 (메인 채팅 패널과 높이 맞춤)
   - 세로는 제목 줄(아래 여백 22px 제외)의 가운데 */
const HeaderActions = styled.div`
  position: absolute;
  right: 30px;
  top: calc((100% - 22px) / 2);
  transform: translateY(-50%);
  display: flex;
  gap: 8px;
`;

/* 남은 질문 수 (메인 채팅 제목 줄): 제목보다 작고 옅게
   가운데 장식(리본) 오른쪽 선이 끝나는 지점 바로 옆에 배치
   - 가운데 장식(DividerWrap)은 너비 120px, 가운데 정렬 → 오른쪽 끝 = 50% + 60px
   - 세로는 제목 줄(아래 여백 22px 제외)의 가운데 */
const QuestionBadge = styled.span`
  position: absolute;
  left: calc(50% + 66px);
  top: calc((100% - 22px) / 2);
  transform: translateY(-50%);
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  padding: 2px 10px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--surface-2);
  white-space: nowrap;

  span {
    color: var(--text-3);
    font-size: 12px;
    font-weight: 500;
  }

  strong {
    color: ${({ $empty }) => ($empty ? "var(--danger)" : "var(--text-2)")};
    font-size: 14px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
`;

const ConnectionStatus = styled.span`
  color: ${({ $connected }) =>
    $connected ? "var(--success)" : "var(--danger)"};
  font-size: 13px;
  font-weight: 600;
`;

/* 패널 제목 + 장식 구분선 */
function ChatPanelHeader({ icon, title, count, badge }) {
  return (
    <PanelHeader>
      <HomeIcon name={icon} size={30} />
      <h3>{title}</h3>
      {count != null && (
        <CountBadge aria-label={`참가 중 ${count}명`}>{count}</CountBadge>
      )}
      {badge}
      <DividerWrap>
        <Divider />
      </DividerWrap>
    </PanelHeader>
  );
}

// WebSocket 주소 (WS_URL 이 "/ws" 형태이거나 전체 URL 이어도 처리)
// 백엔드 WebSocketAuthInterceptor 가 token 파라미터로 로그인 사용자를 확인한다
const buildWsUrl = (accessToken) => {
  const wsUrl = new URL(WS_URL, window.location.href);
  wsUrl.protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  wsUrl.searchParams.set("token", accessToken);
  return wsUrl.toString();
};

// AI 에이전트 질문 수 제한 기본값 (서버가 questionLimit 을 보내면 그 값 사용)
const AI_QUESTION_LIMIT = 20;
// 질문으로 세지 않는 보낸 사람 (서버 ChatService 와 같은 기준)
const NOT_QUESTION_SENDERS = ["AI_AGENT", "SYSTEM", "시스템"];

// AI Agent 패널 첫 안내 (화면에만 표시, 서버로 보내지 않음)
const AI_GREETINGS = [
  { local: true, message: "안녕하세요. AI Agent입니다." },
  { local: true, message: "게임 중 단서와 상황을 분석해 드리겠습니다." },
];

// 맨 아래에서 이 거리(px) 안이면 "맨 아래를 보는 중"으로 판단
const NEAR_BOTTOM_PX = 80;

/* 채팅 자동 스크롤
   - 맨 아래를 보고 있을 때만 새 메시지를 따라 내려감
   - 위로 올려 읽는 중이면 보던 위치 그대로 두고, 안 읽은 새 메시지 수만 셈
   - 내가 보낸 메시지는 항상 맨 아래로 */
function useChatAutoScroll(messages, isMine) {
  const ref = useRef(null);
  const atBottomRef = useRef(true);
  const prevLengthRef = useRef(messages.length);
  const [unread, setUnread] = useState(0);

  const handleScroll = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    atBottomRef.current =
      el.scrollHeight - el.scrollTop - el.clientHeight <= NEAR_BOTTOM_PX;
    if (atBottomRef.current) setUnread(0);
  }, []);

  useEffect(() => {
    const el = ref.current;
    const added = messages.length - prevLengthRef.current;
    prevLengthRef.current = messages.length;
    if (!el || added <= 0) return;

    const last = messages[messages.length - 1];
    if (atBottomRef.current || isMine(last)) {
      el.scrollTop = el.scrollHeight;
      atBottomRef.current = true;
      setUnread(0);
    } else {
      setUnread((n) => n + added);
    }
  }, [messages, isMine]);

  const scrollToBottom = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    atBottomRef.current = true;
    setUnread(0);
  }, []);

  return { ref, handleScroll, unread, scrollToBottom };
}

function Chatting() {
  const { roomId } = useParams();
  const navigate = useNavigate();

  const wsRef = useRef(null);
  // AI 에이전트 채팅방 전용 WebSocket (일반 채팅과 연결을 분리)
  const agentWsRef = useRef(null);
  const loginAlertShownRef = useRef(false);
  // 방장이 직접 방을 종료하는 중인지 (서버의 ROOM_CLOSED 알림과 중복 안내 방지)
  const closingRef = useRef(false);

  const [room, setRoom] = useState(null);
  const [isConnected, setIsConnected] = useState(false);

  const [participants, setParticipants] = useState([]);
  const { profile } = useOutletContext();
  const userId = profile?.userId;
  const [mainMessage, setMainMessage] = useState("");
  const [mainMessages, setMainMessages] = useState([]);

  // 방장 여부: DB 의 owner_user_id 와 내 아이디 비교 (방 정보를 불러오기 전엔 null)
  const isOwner = room ? room.ownerUserId === userId : null;

  const [aiMessage, setAiMessage] = useState("");
  const [aiMessages, setAiMessages] = useState(AI_GREETINGS);
  // 같은 게임의 AI 에이전트 방 ID (undefined: 조회 중, null: AI 방이 없는 예전 방)
  const [agentRoomId, setAgentRoomId] = useState(undefined);
  // AI 질문 수 (DB 기준으로 불러오고, 질문이 올 때마다 1씩 증가)
  const [questionLimit, setQuestionLimit] = useState(AI_QUESTION_LIMIT);
  const [questionsUsed, setQuestionsUsed] = useState(null);
  const questionsLeft =
    questionsUsed == null ? null : Math.max(questionLimit - questionsUsed, 0);

  // 채팅방 정보 조회
  useEffect(() => {
    let cancelled = false;

    const fetchRoom = async () => {
      try {
        const response = await AxiosApi.chatRoom(roomId);

        if (!cancelled) {
          setRoom(response.data);
        }
      } catch (error) {
        console.error("채팅방 조회 실패:", error);

        // 401 은 로그인 만료라 AxiosInstance 에서 이미 안내하므로 경고를 또 띄우지 않는다
        if (!cancelled && error.response?.status !== 401) {
          alert(
            error.response?.status === 404
              ? "이미 종료된 채팅방입니다."
              : "채팅방 정보를 불러올 수 없습니다.",
          );
          navigate("/", { replace: true });
        }
      }
    };

    // 로그인 안 된 상태는 아래 WebSocket 쪽에서 "로그인이 필요합니다" 로 한 번만 안내
    if (roomId && getAccessToken()) {
      fetchRoom();
    }

    return () => {
      cancelled = true;
    };
  }, [roomId, navigate]);

  // DB 참가자 목록 조회
  const fetchParticipants = useCallback(async () => {
    if (!roomId || !getAccessToken()) return;

    try {
      const response = await AxiosApi.chatParticipants(roomId);
      setParticipants(response.data || []);
    } catch (error) {
      console.error("참가자 목록 조회 실패:", error);
    }
  }, [roomId]);

  // 참가자 목록 주기적 갱신
  useEffect(() => {
    fetchParticipants();

    const intervalId = setInterval(() => {
      fetchParticipants();
    }, 3000);

    return () => {
      clearInterval(intervalId);
    };
  }, [fetchParticipants]);

  // WebSocket 연결 및 JWT 인증
  useEffect(() => {
    if (!roomId) return;

    const accessToken = getAccessToken();

    if (!accessToken) {
      console.error("로그인 토큰이 없습니다.");

      // StrictMode 에서 effect 가 두 번 실행돼도 경고는 한 번만
      if (!loginAlertShownRef.current) {
        loginAlertShownRef.current = true;
        alert("로그인이 필요합니다.");
        navigate("/login");
      }
      return;
    }

    let closedByServer = false;
    let ws;

    try {
      ws = new WebSocket(buildWsUrl(accessToken));
      wsRef.current = ws;
    } catch (error) {
      console.error("WebSocket 생성 실패:", error);
      return;
    }

    ws.onopen = () => {
      console.log("WebSocket 연결 성공");
      setIsConnected(true);

      // sender는 보내지 않음.
      // 백엔드가 JWT에서 userId를 가져와야 함.
      const enterMessage = {
        type: "ENTER",
        roomId,
        message: "",
      };

      ws.send(JSON.stringify(enterMessage));

      // 입장 처리 후 DB 참가자 목록 갱신
      fetchParticipants();
    };

    ws.onmessage = (event) => {
      console.log("서버 원본 메시지:", event.data);

      try {
        const data = JSON.parse(event.data);

        if (data.type === "ROOM_CLOSED") {
          closedByServer = true;
          // 내가 종료한 경우는 종료 처리 쪽에서 안내하므로 여기선 넘어감
          if (closingRef.current) return;
          alert("채팅방이 종료되었습니다.");
          navigate("/", { replace: true });
          return;
        }

        // 정원(최대 6명)이 차서 입장 거부됨 → 안내 후 홈으로
        if (data.type === "ROOM_FULL") {
          closedByServer = true;
          alert(data.message || "방이 가득 찼습니다.");
          navigate("/", { replace: true });
          return;
        }

        // 서버가 거부한 경우(보낸 사람에게만 옴)
        if (data.type === "ERROR") {
          alert(data.message);
          return;
        }

        setMainMessages((prev) => [...prev, data]);

        // 입장/퇴장 알림을 받으면 참가자 목록도 갱신
        if (
          data.message?.includes("입장했습니다") ||
          data.message?.includes("퇴장했습니다")
        ) {
          fetchParticipants();
        }
      } catch (error) {
        console.error("메시지 JSON 변환 실패:", error);
      }
    };

    ws.onerror = (error) => {
      console.error("WebSocket 오류:", error);
      setIsConnected(false);
    };

    ws.onclose = (event) => {
      console.log("WebSocket 연결 종료:", {
        code: event.code,
        reason: event.reason,
        wasClean: event.wasClean,
      });

      setIsConnected(false);

      if (wsRef.current === ws) {
        wsRef.current = null;
      }

      fetchParticipants();
    };

    return () => {
      if (ws.readyState === WebSocket.OPEN) {
        if (!closedByServer) {
          ws.send(
            JSON.stringify({
              type: "CLOSE",
              roomId,
              message: "",
            }),
          );
        }

        ws.close();
      } else if (ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }

      if (wsRef.current === ws) {
        wsRef.current = null;
      }
    };
  }, [roomId, navigate, fetchParticipants]);

  // 새 메시지 스크롤: 맨 아래를 보고 있을 때만 따라 내려감 (위로 올려 읽는 중이면 위치 유지)
  const isMyMessage = useCallback(
    (msg) => !!msg && !msg.local && msg.sender === userId,
    [userId],
  );
  const mainScroll = useChatAutoScroll(mainMessages, isMyMessage);
  const aiScroll = useChatAutoScroll(aiMessages, isMyMessage);

  // 같은 게임의 AI 에이전트 방 ID 조회
  useEffect(() => {
    if (!roomId || !getAccessToken()) return;
    let cancelled = false;

    AxiosApi.chatGameRooms(roomId)
      .then(({ data }) => {
        if (cancelled) return;
        setAgentRoomId(data?.agentRoomId ?? null);
        setQuestionLimit(data?.questionLimit ?? AI_QUESTION_LIMIT);
        setQuestionsUsed(data?.questionsUsed ?? 0);
      })
      .catch((error) => {
        console.error("AI 채팅방 조회 실패:", error);
        if (!cancelled) setAgentRoomId(null);
      });

    return () => {
      cancelled = true;
    };
  }, [roomId]);

  // AI 에이전트 방 WebSocket 연결 (일반 채팅과 별도 연결)
  useEffect(() => {
    if (!agentRoomId) return;

    const accessToken = getAccessToken();
    if (!accessToken) return;

    let closedByServer = false;
    let ws;

    try {
      ws = new WebSocket(buildWsUrl(accessToken));
      agentWsRef.current = ws;
    } catch (error) {
      console.error("AI 채팅 WebSocket 생성 실패:", error);
      return;
    }

    ws.onopen = () => {
      ws.send(
        JSON.stringify({ type: "ENTER", roomId: agentRoomId, message: "" }),
      );
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        // 방 종료·정원 초과 안내와 화면 이동은 일반 채팅 연결에서 처리
        if (data.type === "ROOM_CLOSED" || data.type === "ROOM_FULL") {
          closedByServer = true;
          return;
        }

        // 서버가 거부한 경우(예: 방장만 입력 가능) 안내 문구로 표시
        if (data.type === "ERROR") {
          setAiMessages((prev) => [
            ...prev,
            { local: true, error: true, message: data.message },
          ]);
          return;
        }

        if (data.type === "TALK") {
          setAiMessages((prev) => [...prev, data]);

          // 방장의 질문이면 질문 수 +1 (AI 답변은 세지 않음)
          if (!NOT_QUESTION_SENDERS.includes(data.sender)) {
            setQuestionsUsed((prev) => (prev ?? 0) + 1);
          }
        }
      } catch (error) {
        console.error("AI 채팅 메시지 변환 실패:", error);
      }
    };

    ws.onerror = (error) => {
      console.error("AI 채팅 WebSocket 오류:", error);
    };

    ws.onclose = () => {
      if (agentWsRef.current === ws) agentWsRef.current = null;
    };

    return () => {
      if (ws.readyState === WebSocket.OPEN) {
        if (!closedByServer) {
          ws.send(
            JSON.stringify({ type: "CLOSE", roomId: agentRoomId, message: "" }),
          );
        }
        ws.close();
      } else if (ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }
      if (agentWsRef.current === ws) agentWsRef.current = null;
    };
  }, [agentRoomId]);

  // 채팅방 종료 공통 처리 (방 종료 버튼·뒤로가기 모두 사용)
  // 성공하면 true
  const closeRoom = useCallback(async () => {
    if (closingRef.current) return false;
    closingRef.current = true;

    try {
      await AxiosApi.chatDelete(roomId);
      alert("채팅방이 종료되었습니다.");
      navigate("/", { replace: true });
      return true;
    } catch (error) {
      closingRef.current = false;
      console.error("채팅방 삭제 실패:", error);
      console.error("서버 응답:", error.response?.data);
      alert("채팅방 종료에 실패했습니다.");
      return false;
    }
  }, [roomId, navigate]);

  // 방장 이탈 처리 (BrowserRouter 라 useBlocker 를 쓸 수 없어 브라우저 이벤트로 처리, 공통 Layout 은 그대로)
  // - 브라우저 뒤로가기: 확인 후 채팅방 종료(삭제)
  // - 상단 메뉴 링크 이동: 막고 안내
  // - 새로고침·탭 닫기: 브라우저 확인창
  useEffect(() => {
    if (!isOwner) return;

    const OWNER_LEAVE_MSG =
      "방장은 채팅방을 나갈 수 없습니다. 채팅방을 끝내려면 '방 종료'를 눌러 주세요.";
    const BACK_CLOSE_MSG =
      "뒤로 가면 채팅방이 종료되고 모든 채팅 기록이 삭제됩니다.\n채팅방을 종료하시겠습니까?";

    // 같은 주소를 한 칸 더 쌓아 두어 뒤로가기를 이 화면에서 먼저 받는다
    // (라우터가 쓰는 history state 를 그대로 복사해 라우터 동작에 영향 없게)
    const guardState = () => ({ ...window.history.state, ownerGuard: true });
    window.history.pushState(guardState(), "", window.location.href);

    const handlePopState = () => {
      if (closingRef.current) return;

      // 일단 화면은 그대로 두고 (다시 한 칸 쌓기) 종료 여부를 묻는다
      window.history.pushState(guardState(), "", window.location.href);

      if (window.confirm(BACK_CLOSE_MSG)) {
        closeRoom();
      }
    };

    // 상단 메뉴(로고·MY PAGE 등) 링크 클릭
    const handleLinkClick = (e) => {
      const link = e.target.closest?.("a[href]");
      if (!link || closingRef.current) return;
      e.preventDefault();
      e.stopPropagation();
      alert(OWNER_LEAVE_MSG);
    };

    // 새로고침·탭 닫기: 브라우저 확인창 표시
    const handleBeforeUnload = (e) => {
      if (closingRef.current) return;
      e.preventDefault();
      e.returnValue = "";
    };

    window.addEventListener("popstate", handlePopState);
    document.addEventListener("click", handleLinkClick, true);
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("popstate", handlePopState);
      document.removeEventListener("click", handleLinkClick, true);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [isOwner, closeRoom]);

  // 참가자 나가기 (방장이 아닐 때) - 화면을 떠나면 WebSocket 정리에서 퇴장 처리됨
  const handleLeave = () => {
    if (!window.confirm("채팅방에서 나가시겠습니까?")) return;
    navigate("/", { replace: true });
  };

  // 방 종료 버튼 (방장만)
  const handleExit = async () => {
    const confirmDelete = window.confirm(
      "채팅방을 종료하고 모든 채팅 기록을 삭제하시겠습니까?",
    );

    if (!confirmDelete) return;

    await closeRoom();
  };

  // 메인 채팅 전송
  const handleMainSend = () => {
    const message = mainMessage.trim();

    if (!message) return;

    const ws = wsRef.current;

    if (!ws || ws.readyState !== WebSocket.OPEN) {
      alert("채팅 서버에 연결되지 않았습니다.");
      return;
    }

    const chatData = {
      type: "TALK",
      roomId,
      message,
    };

    try {
      ws.send(JSON.stringify(chatData));
      setMainMessage("");
    } catch (error) {
      console.error("메시지 전송 실패:", error);
    }
  };

  // AI Agent 패널에 화면 안내 추가 (서버로 보내지 않음)
  const pushAgentNotice = useCallback((message) => {
    setAiMessages((prev) => [...prev, { local: true, message }]);
  }, []);

  // 힌트 (방장만). TODO: 백엔드 힌트 API 가 생기면 여기서 요청
  const handleHint = () => {
    if (!isOwner) return;
    pushAgentNotice("힌트 기능은 준비 중입니다.");
  };

  // 정답 (방장만). TODO: 백엔드 정답 제출 API 가 생기면 여기서 요청
  const handleAnswer = () => {
    if (!isOwner) return;
    pushAgentNotice("정답 제출 기능은 준비 중입니다.");
  };

  // AI Agent 전송 (방장만, AI 에이전트 방 WebSocket 으로 전송)
  // 서버가 같은 방 접속자 모두에게 돌려주므로 화면에는 받은 메시지로 표시된다
  const handleAiSend = () => {
    const message = aiMessage.trim();

    if (!message || !isOwner || !agentRoomId) return;

    if (questionsLeft === 0) {
      alert(`질문은 최대 ${questionLimit}개까지 할 수 있습니다.`);
      return;
    }

    const ws = agentWsRef.current;

    if (!ws || ws.readyState !== WebSocket.OPEN) {
      alert("AI 채팅 서버에 연결되지 않았습니다.");
      return;
    }

    try {
      ws.send(JSON.stringify({ type: "TALK", roomId: agentRoomId, message }));
      setAiMessage("");
    } catch (error) {
      console.error("AI 메시지 전송 실패:", error);
    }
  };

  return (
    <PageShell>
      <Container>
        <Header>
          <HeaderText>
            <Title title={room?.name}>
              {room?.name || "AI 미스터리 채팅방"}
            </Title>

            <RoomInfo>
              <span>방 ID: {roomId}</span>
              <ConnectionStatus $connected={isConnected}>
                {isConnected ? "● 연결됨" : "● 연결 끊김"}
              </ConnectionStatus>
            </RoomInfo>
          </HeaderText>

          {/* 방장: 방 종료 / 참가자: 나가기 (방 정보를 불러온 뒤 표시) */}
          {isOwner === true && (
            <ExitButton onClick={handleExit}>방 종료</ExitButton>
          )}
          {isOwner === false && (
            <LeaveButton onClick={handleLeave}>나가기</LeaveButton>
          )}
        </Header>

        <ChatGrid>
          {/* 참가자 목록 */}
          <ChatPanel forwardedAs="aside">
            <ChatPanelHeader
              icon="users"
              title="참가자 목록"
              count={participants.filter((p) => p.status === "JOINED").length}
            />

            <Content>
              {participants.length === 0 ? (
                <EmptyText>참가자가 없습니다.</EmptyText>
              ) : (
                participants.map((participant) => {
                  const joined = participant.status === "JOINED";

                  return (
                    <Participant key={participant.userId} $joined={joined}>
                      <ParticipantName
                        title={participant.nickname || participant.userId}
                      >
                        {participant.nickname || participant.userId}
                        {room?.ownerUserId === participant.userId && " (방장)"}
                      </ParticipantName>
                      <ParticipantStatus $joined={joined}>
                        {joined ? "참가 중" : "퇴장"}
                      </ParticipantStatus>
                    </Participant>
                  );
                })
              )}
            </Content>
          </ChatPanel>

          {/* 메인 채팅 */}
          <ChatPanel forwardedAs="section">
            {/* 남은 질문 수: 메인 채팅 제목 옆 (예: 남은 질문 18/20) */}
            <ChatPanelHeader
              icon="chat"
              title="메인 채팅"
              badge={
                agentRoomId && questionsLeft != null ? (
                  <QuestionBadge
                    $empty={questionsLeft === 0}
                    aria-label={`남은 질문 ${questionsLeft}개 / ${questionLimit}개`}
                  >
                    <span>남은 질문</span>
                    <strong>
                      {questionsLeft}/{questionLimit}
                    </strong>
                  </QuestionBadge>
                ) : null
              }
            />

            <ChatScrollArea>
              <Content ref={mainScroll.ref} onScroll={mainScroll.handleScroll}>
                {mainMessages.map((msg, index) => {
                  const isSystem = !msg.sender;
                  const isMine = msg.sender === userId;
                  // 화면에는 닉네임 (구버전 서버 대비 없으면 userId)
                  const name = msg.nickname || msg.sender;

                  return (
                    <MessageRow
                      key={index}
                      $isMine={isMine}
                      $isSystem={isSystem}
                    >
                      <Message $isMine={isMine} $isSystem={isSystem}>
                        <strong>
                          {isSystem ? "시스템" : isMine ? `${name} (나)` : name}
                        </strong>

                        <div>{msg.message}</div>
                      </Message>
                    </MessageRow>
                  );
                })}
              </Content>
              {mainScroll.unread > 0 && (
                <NewMessageButton
                  type="button"
                  onClick={mainScroll.scrollToBottom}
                >
                  새 메시지 {mainScroll.unread}개 ↓
                </NewMessageButton>
              )}
            </ChatScrollArea>

            <ChatInputArea>
              <ChatInput
                value={mainMessage}
                onChange={(e) => setMainMessage(e.target.value)}
                onSend={handleMainSend}
                placeholder="메시지를 입력하세요."
              />
            </ChatInputArea>
          </ChatPanel>

          {/* AI Agent */}
          <ChatPanel forwardedAs="section">
            {/* 힌트·정답: 남은 질문이 있던 자리 (방장만 누를 수 있음) */}
            <ChatPanelHeader
              icon="book"
              title="AI Agent"
              badge={
                <HeaderActions
                  title={isOwner ? undefined : "방장만 사용할 수 있어요."}
                >
                  <Btn onClick={handleHint} disabled={!isOwner || !agentRoomId}>
                    힌트
                  </Btn>
                  <Btn
                    onClick={handleAnswer}
                    disabled={!isOwner || !agentRoomId}
                  >
                    정답
                  </Btn>
                </HeaderActions>
              }
            />

            <ChatScrollArea>
              <Content ref={aiScroll.ref} onScroll={aiScroll.handleScroll}>
                {/* 메인 채팅과 같은 줄 간격(MessageRow) 적용 */}
                {aiMessages.map((msg, index) => {
                  // 화면 안내(첫 인사·거부 안내)는 AI Agent 이름으로 왼쪽에 표시
                  const isMine = !msg.local && msg.sender === userId;
                  // 방장이 보낸 질문: 모든 사람 화면에서 오른쪽·강조색으로 표시
                  const isOwnerMsg =
                    !msg.local && msg.sender === room?.ownerUserId;
                  const name = msg.local
                    ? "AI Agent"
                    : msg.nickname || msg.sender;
                  const label = isMine
                    ? `${name} (나)`
                    : isOwnerMsg
                      ? `${name} (방장)`
                      : name;

                  return (
                    <MessageRow key={index} $isMine={isOwnerMsg || isMine}>
                      <Message $isMine={isOwnerMsg || isMine}>
                        <strong>{label}</strong>
                        <div>{msg.message}</div>
                      </Message>
                    </MessageRow>
                  );
                })}
              </Content>
              {aiScroll.unread > 0 && (
                <NewMessageButton
                  type="button"
                  onClick={aiScroll.scrollToBottom}
                >
                  새 메시지 {aiScroll.unread}개 ↓
                </NewMessageButton>
              )}
            </ChatScrollArea>

            {/* AI 에이전트 입력: 방장만 입력·전송 가능
                참가자는 비활성 입력창만 보이고 전송 버튼은 숨김 (서버에서도 한 번 더 확인) */}
            {isOwner !== null && (
              <ChatInputArea $hideSend={!isOwner}>
                <ChatInput
                  value={aiMessage}
                  onChange={(e) => setAiMessage(e.target.value)}
                  onSend={handleAiSend}
                  placeholder={
                    !isOwner
                      ? "방장만 입력할 수 있습니다."
                      : agentRoomId === undefined
                        ? "불러오는 중…"
                        : agentRoomId === null
                          ? "AI 채팅방이 없는 방입니다."
                          : questionsLeft === 0
                            ? "질문을 모두 사용했습니다."
                            : "AI에게 질문하세요."
                  }
                  disabled={!isOwner || !agentRoomId || questionsLeft === 0}
                />
              </ChatInputArea>
            )}
          </ChatPanel>
        </ChatGrid>
      </Container>
    </PageShell>
  );
}

export default Chatting;
