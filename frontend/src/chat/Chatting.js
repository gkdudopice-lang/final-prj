import React, { useEffect, useRef, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import styled from "styled-components";
import AxiosApi from "../api/AxiosApi";
import { WS_URL, getAccessToken } from "../api/AxiosInstance";

import PageShell from "../components/pagedesign/PageShell";
import Panel from "../components/pagedesign/Panel";
import Divider from "../components/pagedesign/Divider";
import { HomeIcon } from "../pages/Home";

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
  background: #f7f6fa;
  border-radius: 8px;
  overflow-wrap: anywhere;
`;

const ParticipantStatus = styled.span`
  float: right;
  color: ${({ $joined }) => ($joined ? "#27ae60" : "#999")};
  font-size: 12px;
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

  const generalWsRef = useRef(null);
  const agentWsRef = useRef(null);
  const mainContentRef = useRef(null);
  const aiContentRef = useRef(null);

  const [room, setRoom] = useState(null);
  const [gameRooms, setGameRooms] = useState(null);
  const [userId, setUserId] = useState(null);

  const [isConnected, setIsConnected] = useState(false);
  const [isAgentConnected, setIsAgentConnected] = useState(false);
  const [participants, setParticipants] = useState([]);

  const [mainMessage, setMainMessage] = useState("");
  const [mainMessages, setMainMessages] = useState([]);
  const [aiMessage, setAiMessage] = useState("");
  const [aiMessages, setAiMessages] = useState([]);

  const generalRoomId = gameRooms?.generalRoomId;
  const agentRoomId = gameRooms?.agentRoomId;
  const isHost = Boolean(
    room?.ownerUserId && userId && room.ownerUserId === userId,
  );

  // JWT에서 로그인 사용자 ID 확인
  useEffect(() => {
    const token = getAccessToken();

    if (!token) {
      alert("로그인이 필요합니다.");
      navigate("/login", { replace: true });
      return;
    }

    try {
      const payload = token.split(".")[1];
      const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
      const decoded = JSON.parse(
        atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")),
      );
      setUserId(decoded.sub);
    } catch (error) {
      console.error("JWT 정보 확인 실패:", error);
      navigate("/login", { replace: true });
    }
  }, [navigate]);

  // GENERAL/AGENT 채팅방 ID 및 방장 정보 조회
  useEffect(() => {
    if (!roomId) return;

    let cancelled = false;

    const fetchRoomInfo = async () => {
      try {
        const [roomRes, gameRes] = await Promise.all([
          AxiosApi.chatRoom(roomId),
          AxiosApi.chatGameRooms(roomId),
        ]);

        if (cancelled) return;

        setRoom(roomRes.data);
        setGameRooms(gameRes.data);

        console.log("게임방 연결 정보:", gameRes.data);
      } catch (error) {
        console.error("게임방 정보 조회 실패:", error);
        if (!cancelled) {
          alert("게임방 정보를 불러올 수 없습니다.");
          navigate("/chat", { replace: true });
        }
      }
    };

    fetchRoomInfo();

    return () => {
      cancelled = true;
    };
  }, [roomId, navigate]);

  // 참가자 목록: GENERAL 방 기준
  const fetchParticipants = useCallback(async () => {
    if (!generalRoomId) return;

    try {
      const response = await AxiosApi.chatParticipants(generalRoomId);
      setParticipants(response.data || []);
    } catch (error) {
      console.error("참가자 조회 실패:", error);
    }
  }, [generalRoomId]);

  useEffect(() => {
    if (!generalRoomId) return;

    fetchParticipants();
    const intervalId = setInterval(fetchParticipants, 3000);

    return () => clearInterval(intervalId);
  }, [generalRoomId, fetchParticipants]);

  // GENERAL 채팅 WebSocket
  useEffect(() => {
    if (!generalRoomId || !userId) return;

    const token = getAccessToken();
    if (!token) return;

    let closedByServer = false;
    const wsUrl = new URL(WS_URL, window.location.href);

    if (wsUrl.protocol === "http:") wsUrl.protocol = "ws:";
    if (wsUrl.protocol === "https:") wsUrl.protocol = "wss:";

    wsUrl.searchParams.set("token", token);

    const ws = new WebSocket(wsUrl.toString());
    generalWsRef.current = ws;

    ws.onopen = () => {
      console.log("GENERAL WebSocket 연결 성공");
      setIsConnected(true);

      ws.send(
        JSON.stringify({
          type: "ENTER",
          roomId: generalRoomId,
          message: "",
        }),
      );

      fetchParticipants();
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === "ROOM_CLOSED") {
          closedByServer = true;
          alert("채팅방이 종료되었습니다.");
          navigate("/", { replace: true });
          return;
        }

        setMainMessages((prev) => [...prev, data]);

        if (
          data.message?.includes("입장했습니다") ||
          data.message?.includes("퇴장했습니다")
        ) {
          fetchParticipants();
        }
      } catch (error) {
        console.error("GENERAL 메시지 처리 실패:", error);
      }
    };

    ws.onerror = (error) => {
      console.error("GENERAL WebSocket 오류:", error);
      setIsConnected(false);
    };

    ws.onclose = () => {
      setIsConnected(false);
      if (generalWsRef.current === ws) {
        generalWsRef.current = null;
      }
    };

    return () => {
      if (ws.readyState === WebSocket.OPEN) {
        if (!closedByServer) {
          ws.send(
            JSON.stringify({
              type: "CLOSE",
              roomId: generalRoomId,
              message: "",
            }),
          );
        }
        ws.close();
      } else if (ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }

      if (generalWsRef.current === ws) {
        generalWsRef.current = null;
      }
    };
  }, [generalRoomId, userId, navigate, fetchParticipants]);

  // AGENT 채팅 WebSocket: 방장만 연결
  useEffect(() => {
    if (!agentRoomId || !isHost) return;

    const token = getAccessToken();
    if (!token) return;

    const wsUrl = new URL(WS_URL, window.location.href);

    if (wsUrl.protocol === "http:") wsUrl.protocol = "ws:";
    if (wsUrl.protocol === "https:") wsUrl.protocol = "wss:";

    wsUrl.searchParams.set("token", token);

    const ws = new WebSocket(wsUrl.toString());
    agentWsRef.current = ws;

    ws.onopen = () => {
      console.log("AGENT WebSocket 연결 성공");

      ws.send(
        JSON.stringify({
          type: "ENTER",
          roomId: agentRoomId,
          message: "",
        }),
      );

      setIsAgentConnected(true);
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === "ROOM_CLOSED") {
          setIsAgentConnected(false);
          return;
        }

        setAiMessages((prev) => [...prev, data]);
      } catch (error) {
        console.error("AGENT 메시지 처리 실패:", error);
      }
    };

    ws.onerror = (error) => {
      console.error("AGENT WebSocket 오류:", error);
      setIsAgentConnected(false);
    };

    ws.onclose = () => {
      setIsAgentConnected(false);
      if (agentWsRef.current === ws) {
        agentWsRef.current = null;
      }
    };

    return () => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(
          JSON.stringify({
            type: "CLOSE",
            roomId: agentRoomId,
            message: "",
          }),
        );
        ws.close();
      } else if (ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }

      if (agentWsRef.current === ws) {
        agentWsRef.current = null;
      }
    };
  }, [agentRoomId, isHost]);

  // 스크롤
  useEffect(() => {
    if (mainContentRef.current) {
      mainContentRef.current.scrollTop = mainContentRef.current.scrollHeight;
    }
  }, [mainMessages]);

  useEffect(() => {
    if (aiContentRef.current) {
      aiContentRef.current.scrollTop = aiContentRef.current.scrollHeight;
    }
  }, [aiMessages]);

  // 게임방 종료
  const handleExit = async () => {
    if (!isHost) return;

    const confirmed = window.confirm(
      "채팅방을 종료하고 모든 채팅 기록을 삭제하시겠습니까?",
    );

    if (!confirmed) return;

    try {
      await AxiosApi.chatDelete(generalRoomId);
      alert("채팅방이 삭제되었습니다.");
      navigate("/", { replace: true });
    } catch (error) {
      console.error("채팅방 삭제 실패:", error);
      alert("채팅방 삭제에 실패했습니다.");
    }
  };

  // GENERAL 메시지 전송
  const handleMainSend = () => {
    const message = mainMessage.trim();
    if (!message) return;

    const ws = generalWsRef.current;

    if (!ws || ws.readyState !== WebSocket.OPEN) {
      alert("일반 채팅 서버에 연결되지 않았습니다.");
      return;
    }

    ws.send(
      JSON.stringify({
        type: "TALK",
        roomId: generalRoomId,
        message,
      }),
    );

    setMainMessage("");
  };

  // AGENT 메시지 전송
  const handleAiSend = () => {
    const message = aiMessage.trim();

    if (!message || !isHost || !agentRoomId) return;

    const ws = agentWsRef.current;

    if (!ws || ws.readyState !== WebSocket.OPEN) {
      alert("AI Agent 채팅 서버에 연결되지 않았습니다.");
      return;
    }

    ws.send(
      JSON.stringify({
        type: "TALK",
        roomId: agentRoomId,
        message,
      }),
    );

    // 서버가 전송한 메시지를 수신할 때 화면에 표시
    setAiMessage("");
  };

  // 기존 return JSX 유지

  return (
    <PageShell>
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

          {isHost && <ExitButton onClick={handleExit}>방 종료</ExitButton>}
        </Header>

        <ChatGrid>
          {/* 참가자 목록 */}
          <ChatPanel forwardedAs="section">
            <ChatPanelHeader
              icon="users"
              title={`참가자 목록 (${participants.filter((p) => p.status === "JOINED").length})`}
            />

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
          </ChatPanel>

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

            <Content ref={aiContentRef}>
              {aiMessages.map((msg, index) => (
                <Message key={index}>
                  <strong>{msg.sender || "시스템"}</strong>
                  <div>{msg.message}</div>
                </Message>
              ))}
            </Content>
            {isHost ? (
              <InputArea>
                <Input
                  value={aiMessage}
                  onChange={(e) => setAiMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleAiSend();
                  }}
                  placeholder={
                    isAgentConnected
                      ? "AI에게 질문하세요."
                      : "AI Agent 연결 대기 중..."
                  }
                  disabled={!isAgentConnected}
                />
                <SendButton onClick={handleAiSend} disabled={!isAgentConnected}>
                  전송
                </SendButton>
              </InputArea>
            ) : (
              <InputArea>
                <p>AI Agent 채팅은 방장만 이용할 수 있습니다.</p>
              </InputArea>
            )}
          </ChatPanel>
        </ChatGrid>
      </Container>
    </PageShell>
  );
}

export default Chatting;
