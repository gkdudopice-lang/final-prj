import React, { useEffect, useRef } from "react";
import styled from "styled-components";
import Btn from "./Btn";

/* 채팅 입력줄 공통 컴포넌트
   - 패널 하단에 붙는 형태(윗선으로 구분)라 별도 카드 배경은 두지 않는다
   - 버튼은 공통 Btn 을 그대로 쓰고 크기만 맞춘다
   - Enter 전송 / Shift+Enter 줄바꿈, 한글 조합 중 Enter 는 무시 */

const ChatForm = styled.form`
  flex-shrink: 0;
  display: flex;
  align-items: flex-end;
  gap: 8px;
  width: 100%;
  padding-top: 14px;
  border-top: 1px solid var(--border-soft);
`;

const StyledTextarea = styled.textarea`
  flex: 1;
  min-width: 0;
  min-height: 48px; /* 한 줄일 때 48px, 길어지면 120px 까지 늘어남 */
  max-height: 120px;
  resize: none;
  overflow-y: auto;

  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: 8px;

  background-color: var(--surface);
  color: var(--text);
  font-size: 14px;
  font-family: inherit;
  line-height: 1.5;

  &::placeholder {
    color: var(--text-3);
  }

  &:focus {
    outline: 2px solid var(--primary);
    outline-offset: 1px;
  }

  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
`;

const SendBtn = styled(Btn)`
  flex-shrink: 0;
  white-space: nowrap;
  height: 48px;
  padding: 0 20px;
  font-size: 14px;
`;

const ChatInput = ({
  value,
  onChange,
  onSend,
  placeholder = "메시지를 입력하세요.",
  disabled = false,
}) => {
  const textareaRef = useRef(null);

  // 입력 길이에 맞춰 높이 자동 조절 (max-height 까지)
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [value]);

  const canSend = !disabled && !!value?.trim();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canSend) return;
    onSend?.();
  };

  const handleKeyDown = (e) => {
    // 한글 입력 중 Enter 는 조합 확정용이라 전송하면 두 번 보내진다
    if (e.nativeEvent.isComposing) return;

    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <ChatForm onSubmit={handleSubmit}>
      <StyledTextarea
        ref={textareaRef}
        rows={1}
        value={value}
        onChange={onChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        disabled={disabled}
      />

      <SendBtn type="submit" disabled={!canSend}>
        전송
      </SendBtn>
    </ChatForm>
  );
};

export default ChatInput;
