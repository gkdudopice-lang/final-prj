import React, { useEffect, useRef, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import styled from "styled-components";
import {
  getChatRoom,
  getChatParticipants,
  deleteChatRoom,
} from "../api/AxiosApi";
import { WS_URL } from "../api/AxiosInstance";

import PageShell from "../components/pagedesign/PageShell";
import Panel from "../components/pagedesign/Panel";
import Divider from "../components/pagedesign/Divider";
import { HomeIcon } from "../pages/Home";

/* ==============================
   디자인 (홈 화면과 같은 테마 변수 사용)
============================== */

const Container = styled.div`
  width: 100%;
  min-height: 100%;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 10px;
  color: var(--text);
  font-family: "Noto Sans KR", "Malgun Gothic", sans-serif;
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

  @media (max-width: 700px) {
    flex-direction: column;
    align-items: flex-start;
    padding: 22px 28px;
  }
`;

const Title = styled.h2`
  margin: 0 0 8px;
  color: var(--text);
  font-family: "Noto Serif KR", "Batang", serif;
  font-size: clamp(24px, 2.1vw, 32px);
  font-weight: 700;
  letter-spacing: -0.8px;
  text-shadow: 0 2px 3px var(--shadow);
`;

const RoomInfo = styled.p`
  margin: 0;
  color: var(--text-2);
  font-size: 13px;
  overflow-wrap: anywhere;
`;

const ExitButton = styled.button`
  flex-shrink: 0;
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

const ChatGrid = styled.div`
  display: grid;
  grid-template-columns: minmax(200px, 0.8fr) minmax(0, 1.5fr) minmax(0, 1.5fr);
  gap: 14px;
  height: 620px;

  @media (max-width: 900px) {
    grid-template-columns: 1fr;
    height: auto;
  }
`;

const ChatPanel = styled(Panel)`
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding: 26px 20px 20px;
  overflow: hidden;

  @media (max-width: 900px) {
    height: 480px;
  }
`;

const PanelHeader = styled.div`
  position: relative;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 8px 22px 30px;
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
    font-family: "Noto Serif KR", "Batang", serif;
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

const Message = styled.div`
  width: fit-content;
  max-width: 85%;
  padding: 10px 14px;
  margin-bottom: 10px;
  border: 1px solid var(--border-soft);
  border-radius: 6px;
  background: var(--surface-2);
  color: var(--text);
  line-height: 1.55;
  overflow-wrap: anywhere;
  box-shadow: 0 2px 4px var(--shadow);

  strong {
    display: block;
    margin-bottom: 2px;
    color: var(--text-2);
    font-size: 12px;
    font-weight: 600;
  }
`;

const InputArea = styled.div`
  flex-shrink: 0;
  display: flex;
  gap: 8px;
  padding-top: 14px;
  border-top: 1px solid var(--border-soft);
`;

const Input = styled.input`
  flex: 1;
  min-width: 0;
  padding: 10px 12px;
  border: 1px solid var(--border-strong);
  border-radius: 4px;
  background: var(--bg);
  color: var(--text);
  box-shadow: inset 0 0 0 2px var(--surface);

  &::placeholder {
    color: var(--text-3);
  }

  &:focus {
    outline: none;
    border-color: var(--text-2);
  }
`;

const SendButton = styled.button`
  flex-shrink: 0;
  padding: 10px 18px;
  border: 1px solid var(--border-strong);
  border-radius: 4px;
  background: var(--primary);
  color: var(--text);
  font-weight: 600;
  transition: background-color 0.2s ease;

  &:hover {
    background: var(--primary-hover);
  }
`;

const Participant = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  margin-bottom: 8px;
<<<<<<< HEAD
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
  overflow-wrap: anywhere;

  &::before {
    content: "";
    flex-shrink: 0;
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: var(--success);
    box-shadow: 0 0 6px var(--success);
  }
=======
  background: #f7f6fa;
  border-radius: 8px;
  overflow-wrap: anywhere;
`;

const ParticipantStatus = styled.span`
  float: right;
  color: ${({ $joined }) => ($joined ? "#27ae60" : "#999")};
  font-size: 12px;
>>>>>>> origin/main
`;

const ConnectionStatus = styled.span`
  color: ${({ $connected }) =>
    $connected ? "var(--success)" : "var(--danger)"};
  font-size: 13px;
  font-weight: 600;
`;

/* 패널 제목 + 장식 구분선 */
function ChatPanelHeader({ icon, title }) {
  return (
    <PanelHeader>
      <HomeIcon name={icon} size={30} />
      <h3>{title}</h3>
      <DividerWrap>
        <Divider />
      </DividerWrap>
    </PanelHeader>
  );
}

function Chatting() {
  const { roomId } = useParams();
  const navigate = useNavigate();

  const wsRef = useRef(null);
  const mainContentRef = useRef(null);

  const [room, setRoom] = useState(null);
  const [isConnected, setIsConnected] = useState(false);

  const [participants, setParticipants] = useState([]);

  const [mainMessage, setMainMessage] = useState("");
  const [mainMessages, setMainMessages] = useState([]);

  const [aiMessage, setAiMessage] = useState("");
  const [aiMessages, setAiMessages] = useState([
    "안녕하세요. AI Agent입니다.",
    "게임 중 단서와 상황을 분석해 드리겠습니다.",
  ]);

  // 채팅방 정보 조회
  useEffect(() => {
    let cancelled = false;

    const fetchRoom = async () => {
      try {
        const response = await getChatRoom(roomId);

        if (!cancelled) {
          setRoom(response.data);
        }
      } catch (error) {
        console.error("채팅방 조회 실패:", error);

        if (!cancelled) {
          alert("채팅방 정보를 불러올 수 없습니다.");
          navigate("/chat");
        }
      }
    };

    if (roomId) {
      fetchRoom();
    }

    return () => {
      cancelled = true;
    };
  }, [roomId, navigate]);

  // DB 참가자 목록 조회
  const fetchParticipants = useCallback(async () => {
    if (!roomId) return;

    try {
      const response = await getChatParticipants(roomId);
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

    const accessToken = localStorage.getItem("accessToken");

    if (!accessToken) {
      console.error("로그인 토큰이 없습니다.");
      alert("로그인이 필요합니다.");
      navigate("/login");
      return;
    }

    let closedByServer = false;
    let ws;

    try {
      // WS_URL이 "/ws" 형태이거나 전체 URL이어도 처리
      const wsUrl = new URL(WS_URL, window.location.href);

      wsUrl.protocol = window.location.protocol === "https:" ? "wss:" : "ws:";

      // 백엔드 WebSocketAuthInterceptor가 token 파라미터를 읽음
      wsUrl.searchParams.set("token", accessToken);

      console.log("WebSocket 연결 주소:", wsUrl.pathname);

      ws = new WebSocket(wsUrl.toString());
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
          alert("채팅방이 종료되었습니다.");
          navigate("/", { replace: true });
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

  // 메시지 수신 시 아래로 스크롤
  useEffect(() => {
    if (mainContentRef.current) {
      mainContentRef.current.scrollTop = mainContentRef.current.scrollHeight;
    }
  }, [mainMessages]);

  // 채팅방 종료
  const handleExit = async () => {
    const confirmDelete = window.confirm(
      "채팅방을 종료하고 모든 채팅 기록을 삭제하시겠습니까?",
    );

    if (!confirmDelete) return;

    try {
      await deleteChatRoom(roomId);
      alert("채팅방이 삭제되었습니다.");
      navigate("/", { replace: true });
    } catch (error) {
      console.error("채팅방 삭제 실패:", error);
      console.error("서버 응답:", error.response?.data);
      alert("채팅방 삭제에 실패했습니다.");
    }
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

  // AI Agent 테스트용 전송
  const handleAiSend = () => {
    const message = aiMessage.trim();

    if (!message) return;

    setAiMessages((prev) => [...prev, `나: ${message}`]);
    setAiMessage("");
  };

  return (
<<<<<<< HEAD
    <PageShell>
      <Container>
        <Header>
          <div>
            <Title>AI 미스터리 채팅방</Title>
            <RoomInfo>
              방 ID: {roomId} |{" "}
              <ConnectionStatus $connected={isConnected}>
                {isConnected ? "● 연결됨" : "● 연결 끊김"}
              </ConnectionStatus>
            </RoomInfo>
          </div>
=======
    <Container>
      <Header>
        <div>
          <Title>{room?.name || "AI 미스터리 채팅방"}</Title>

          <RoomInfo>
            방 ID: {roomId} |{" "}
            <ConnectionStatus $connected={isConnected}>
              {isConnected ? "● 연결됨" : "● 연결 끊김"}
            </ConnectionStatus>
          </RoomInfo>
        </div>
>>>>>>> origin/main

          <ExitButton onClick={handleExit}>방 종료</ExitButton>
        </Header>

<<<<<<< HEAD
        <ChatGrid>
          {/* 참가자 목록 */}
          <ChatPanel forwardedAs="aside">
            <ChatPanelHeader icon="users" title="참가자 목록" />

            <Content>
              <Participant>{sender || "현재 사용자"}</Participant>
            </Content>
          </ChatPanel>
=======
      <ChatGrid>
        {/* 참가자 목록 */}
        <Panel>
          <PanelTitle>
            👥 참가자 목록 (
            {participants.filter((p) => p.status === "JOINED").length})
          </PanelTitle>

          <Content>
            {participants.length === 0 ? (
              <p>참가자가 없습니다.</p>
            ) : (
              participants.map((participant) => {
                const joined = participant.status === "JOINED";

                return (
                  <Participant key={participant.userId}>
                    {joined ? "🟢" : "⚪"} {participant.userId}
                    <ParticipantStatus $joined={joined}>
                      {joined ? "참가 중" : "퇴장"}
                    </ParticipantStatus>
                  </Participant>
                );
              })
            )}
          </Content>
        </Panel>
>>>>>>> origin/main

          {/* 메인 채팅 */}
          <ChatPanel forwardedAs="section">
            <ChatPanelHeader icon="chat" title="메인 채팅" />

            <Content ref={mainContentRef}>
              {mainMessages.map((msg, index) => (
                <Message key={index}>
                  <strong>{msg.sender || "시스템"}</strong>
                  <div>{msg.message}</div>
                </Message>
              ))}
            </Content>

            <InputArea>
              <Input
                value={mainMessage}
                onChange={(e) => setMainMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleMainSend();
                }}
                placeholder="메시지를 입력하세요."
              />

              <SendButton onClick={handleMainSend}>전송</SendButton>
            </InputArea>
          </ChatPanel>

          {/* AI Agent */}
          <ChatPanel forwardedAs="section">
            <ChatPanelHeader icon="book" title="AI Agent" />

            <Content>
              {aiMessages.map((msg, index) => (
                <Message key={index}>{msg}</Message>
              ))}
            </Content>

            <InputArea>
              <Input
                value={aiMessage}
                onChange={(e) => setAiMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleAiSend();
                }}
                placeholder="AI에게 질문하세요."
              />

              <SendButton onClick={handleAiSend}>전송</SendButton>
            </InputArea>
          </ChatPanel>
        </ChatGrid>
      </Container>
    </PageShell>
  );
}

export default Chatting;
