import React, { useEffect, useState } from "react";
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

function Chatting() {
  const { roomId } = useParams();
  const navigate = useNavigate();

  const [room, setRoom] = useState(null);
  const [isOwner, setIsOwner] = useState(false);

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

  // 방장: 방 전체 삭제 / 참가자: 본인 퇴장
  const handleExit = async () => {
    if (isOwner) {
      const confirmDelete = window.confirm(
        "채팅방을 종료하시겠습니까?\n모든 참가자가 퇴장하며 방 목록에서도 사라집니다.",
      );

      if (!confirmDelete) return;

      try {
        await deleteChatRoom(roomId);
        alert("채팅방이 종료되었습니다.");
        navigate("/chat");
      } catch (error) {
        console.error("채팅방 종료 실패:", error);
        alert(error.response?.data?.message || "채팅방 종료에 실패했습니다.");
      }
    } else {
      const confirmExit = window.confirm("채팅방에서 나가시겠습니까?");

      if (!confirmExit) return;

      navigate("/chat");
    }
  };

  const handleMainSend = () => {
    if (!mainMessage.trim()) return;

    setMainMessages((prev) => [...prev, mainMessage]);
    setMainMessage("");
  };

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
          <RoomInfo>방 ID: {roomId}</RoomInfo>
        </div>

        <ExitButton onClick={handleExit}>
          {isOwner ? "방 종료" : "나가기"}
        </ExitButton>
      </Header>

      <ChatGrid>
        <Panel>
          <PanelTitle>👥 참가자 목록</PanelTitle>
          <Content>
            <Participant>🟢 참가자 1</Participant>
            <Participant>🟢 참가자 2</Participant>
            <Participant>⚪ 참가자 3</Participant>
          </Content>
        </Panel>

        <Panel>
          <PanelTitle>💬 메인 채팅</PanelTitle>

          <Content>
            {mainMessages.map((msg, index) => (
              <Message key={index}>{msg}</Message>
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
