import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import styled from "styled-components";
import { getChatRoom, deleteChatRoom } from "../api/AxiosApi";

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

  // 로그인한 사용자 ID
  const sender = localStorage.getItem("userId");

  const [room, setRoom] = useState(null);
  const [isOwner, setIsOwner] = useState(false);
  const [isConnected, setIsConnected] = useState(false);

  const [mainMessage, setMainMessage] = useState("");
  const [mainMessages, setMainMessages] = useState([]);

  const [aiMessage, setAiMessage] = useState("");
  const [aiMessages, setAiMessages] = useState([
    "안녕하세요. AI Agent입니다.",
    "게임 중 단서와 상황을 분석해 드리겠습니다.",
  ]);

  // 채팅방 정보 및 방장 확인
  useEffect(() => {
    const fetchRoom = async () => {
      try {
        const response = await getChatRoom(roomId);
        const roomData = response.data;

        setRoom(roomData);

        const currentUserId = localStorage.getItem("userId");

        setIsOwner(String(currentUserId) === String(roomData.ownerUserId));
      } catch (error) {
        console.error("채팅방 조회 실패:", error);
        alert("채팅방 정보를 불러올 수 없습니다.");
        navigate("/chat");
      }
    };

    fetchRoom();
  }, [roomId, navigate]);

  // WebSocket 연결 및 메시지 수신
  useEffect(() => {
    if (!roomId || !sender) {
      console.error("roomId 또는 로그인 사용자 ID가 없습니다.");
      return;
    }

    let isClosedByServer = false;

    const ws = new WebSocket("ws://localhost:8111/ws");
    wsRef.current = ws;

    ws.onopen = () => {
      console.log("WebSocket 연결 성공");
      setIsConnected(true);

      // 채팅방 입장
      ws.send(
        JSON.stringify({
          type: "ENTER",
          roomId: roomId,
          sender: sender,
          message: "",
        }),
      );
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        console.log("서버에서 받은 메시지:", data);

        // 방장이 채팅방을 종료한 경우
        if (data.type === "ROOM_CLOSED") {
          isClosedByServer = true;
          alert("방장이 채팅방을 종료했습니다.");
          navigate("/", { replace: true });
          return;
        }

        // 메인 채팅 메시지 출력
        setMainMessages((prev) => [...prev, data]);
      } catch (error) {
        console.error("메시지 JSON 처리 실패:", error);
      }
    };

    ws.onerror = (error) => {
      console.error("WebSocket 오류:", error);
      setIsConnected(false);
    };

    ws.onclose = () => {
      console.log("WebSocket 연결 종료");
      setIsConnected(false);
    };

    return () => {
      if (
        ws.readyState === WebSocket.OPEN ||
        ws.readyState === WebSocket.CONNECTING
      ) {
        // 서버에 일반 퇴장 메시지를 보내고 연결 종료
        if (ws.readyState === WebSocket.OPEN && !isClosedByServer) {
          ws.send(
            JSON.stringify({
              type: "CLOSE",
              roomId: roomId,
              sender: sender,
              message: "",
            }),
          );
        }

        ws.close();
      }

      if (wsRef.current === ws) {
        wsRef.current = null;
      }
    };
  }, [roomId, sender, navigate]);

  // 새 메시지가 오면 채팅창 아래로 이동
  useEffect(() => {
    if (mainContentRef.current) {
      mainContentRef.current.scrollTop = mainContentRef.current.scrollHeight;
    }
  }, [mainMessages]);

  // 방장: 방 전체 삭제
  // 누구나 채팅방 종료 가능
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
      console.error("채팅방 삭제 오류:", error);
      console.error("서버 응답:", error.response?.data);

      alert("채팅방 삭제에 실패했습니다.");
    }
  };

  // 메인 채팅 메시지 전송
  const handleMainSend = () => {
    const message = mainMessage.trim();

    if (!message) return;

    const ws = wsRef.current;

    if (!ws || ws.readyState !== WebSocket.OPEN) {
      alert("채팅 서버에 연결되지 않았습니다.");
      return;
    }

    ws.send(
      JSON.stringify({
        type: "TALK",
        roomId: roomId,
        sender: sender,
        message: message,
      }),
    );

    setMainMessage("");
  };

  // AI Agent 메시지 전송 (현재 화면 테스트용)
  const handleAiSend = () => {
    if (!aiMessage.trim()) return;

    setAiMessages((prev) => [...prev, `나: ${aiMessage}`]);

    setAiMessage("");
  };

  return (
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

        <ExitButton onClick={handleExit}>방 종료</ExitButton>
      </Header>

      <ChatGrid>
        {/* 참가자 목록 */}
        <Panel>
          <PanelTitle>👥 참가자 목록</PanelTitle>

          <Content>
            <Participant>🟢 {sender || "현재 사용자"}</Participant>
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
