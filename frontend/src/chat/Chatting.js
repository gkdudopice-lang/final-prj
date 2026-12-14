import React, { useEffect, useRef, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import styled from "styled-components";
import {
  getChatRoom,
  getChatParticipants,
  deleteChatRoom,
} from "../api/AxiosApi";
import { WS_URL } from "../api/AxiosInstance";

const Container = styled.div`
  width: 95%;
  max-width: 1500px;
  margin: 30px auto;
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
`;

const Title = styled.h2`
  margin-bottom: 8px;
`;

const RoomInfo = styled.p`
  color: #777;
  margin-bottom: 20px;
`;

const ExitButton = styled.button`
  padding: 10px 18px;
  border: none;
  border-radius: 8px;
  background: #e74c3c;
  color: white;
  cursor: pointer;
`;

const ChatGrid = styled.div`
  display: grid;
  grid-template-columns: 0.8fr 1.5fr 1.5fr;
  gap: 20px;
  height: 600px;

  @media (max-width: 900px) {
    grid-template-columns: 1fr;
    height: auto;
  }
`;

const Panel = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
  border: 1px solid #ddd;
  border-radius: 12px;
  background: white;
  overflow: hidden;
`;

const PanelTitle = styled.h3`
  margin: 0;
  padding: 18px;
  background: #25213b;
  color: white;
`;

const Content = styled.div`
  flex: 1;
  padding: 15px;
  overflow-y: auto;
`;

const Message = styled.div`
  width: fit-content;
  max-width: 85%;
  padding: 10px 14px;
  margin-bottom: 10px;
  border-radius: 12px;
  background: #f0edfa;
  overflow-wrap: anywhere;
`;

const InputArea = styled.div`
  display: flex;
  gap: 8px;
  padding: 12px;
  border-top: 1px solid #eee;
`;

const Input = styled.input`
  flex: 1;
  min-width: 0;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 8px;
`;

const SendButton = styled.button`
  padding: 10px 15px;
  border: none;
  border-radius: 8px;
  background: #6546c7;
  color: white;
  cursor: pointer;
`;

const Participant = styled.div`
  padding: 12px;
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
  color: ${({ $connected }) => ($connected ? "#27ae60" : "#e74c3c")};
  font-size: 13px;
`;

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

        <ExitButton onClick={handleExit}>방 종료</ExitButton>
      </Header>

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

        {/* 메인 채팅 */}
        <Panel>
          <PanelTitle>💬 메인 채팅</PanelTitle>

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
        </Panel>

        {/* AI Agent */}
        <Panel>
          <PanelTitle>🤖 AI Agent</PanelTitle>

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
        </Panel>
      </ChatGrid>
    </Container>
  );
}

export default Chatting;
