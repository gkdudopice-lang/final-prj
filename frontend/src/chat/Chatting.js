import React, { useState } from "react";
import { useParams } from "react-router-dom";

function Chatting() {
  const { roomId } = useParams();
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);

  const handleSend = () => {
    if (!message.trim()) return;

    setMessages((prev) => [...prev, message]);
    setMessage("");
  };

  return (
    <div>
      <h2>AI 미스터리 채팅방</h2>

      <p>방 ID: {roomId}</p>

      <hr />

      <div>
        {messages.map((msg, index) => (
          <p key={index}>{msg}</p>
        ))}
      </div>

      <input
        type="text"
        placeholder="메시지를 입력하세요."
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") handleSend();
        }}
      />

      <button onClick={handleSend}>전송</button>
    </div>
  );
}

export default Chatting;
