import React from "react";
import styled from "styled-components";
import Avatar from "./Avatar";

const MessageRow = styled.div`
  display: flex;
  align-items: flex-end;
  justify-content: ${({ isMine }) => (isMine ? "flex-end" : "flex-start")};
  gap: 8px;
  width: 100%;
  margin: 12px 0;
`;

const MessageContent = styled.div`
  display: flex;
  flex-direction: column;
  align-items: ${({ isMine }) => (isMine ? "flex-end" : "flex-start")};
  max-width: 70%;
`;

const SenderName = styled.span`
  margin-bottom: 5px;
  color: var(--text-2);
  font-size: 12px;
`;

const Bubble = styled.div`
  padding: 10px 14px;
  border-radius: 14px;

  background-color: ${({ isMine }) =>
    isMine ? "var(--primary)" : "var(--surface-2)"};

  color: var(--text);
  font-size: 14px;
  line-height: 1.5;
  word-break: break-word;
  white-space: pre-wrap;
`;

const MessageTime = styled.span`
  margin-top: 4px;
  color: var(--text-3);
  font-size: 11px;
`;

const MsgBubble = ({ name, message, time, avatar, isMine = false }) => {
  return (
    <MessageRow isMine={isMine}>
      {!isMine && <Avatar src={avatar} name={name} size={36} />}

      <MessageContent isMine={isMine}>
        {!isMine && <SenderName>{name}</SenderName>}

        <Bubble isMine={isMine}>{message}</Bubble>

        {time && <MessageTime>{time}</MessageTime>}
      </MessageContent>
    </MessageRow>
  );
};

export default MsgBubble;
