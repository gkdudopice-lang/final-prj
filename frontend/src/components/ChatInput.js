import React from "react";
import styled from "styled-components";

const ChatForm = styled.form`
  display: flex;
  align-items: flex-end;
  gap: 10px;
  width: 100%;
  padding: 12px;
  background-color: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
`;

const StyledTextarea = styled.textarea`
  flex: 1;
  min-width: 0;
  min-height: 42px;
  max-height: 120px;
  resize: none;

  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: 8px;

  background-color: var(--bg);
  color: var(--text);
  font-size: 14px;
  font-family: inherit;

  &::placeholder {
    color: var(--text-3);
  }

  &:focus {
    outline: 2px solid var(--primary);
    outline-offset: 1px;
  }

  &:disabled {
    opacity: 0.55;
  }
`;

const SendButton = styled.button`
  flex-shrink: 0;
  padding: 10px 18px;

  border: none;
  border-radius: 8px;

  background-color: var(--primary);
  color: var(--text);

  font-size: 14px;
  font-weight: 600;
  cursor: pointer;

  &:hover:not(:disabled) {
    background-color: var(--primary-hover);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const ChatInput = ({
  value,
  onChange,
  onSend,
  placeholder = "메시지를 입력하세요.",
  disabled = false,
}) => {
  const handleSubmit = (e) => {
    e.preventDefault();

    if (!value?.trim() || disabled) return;

    onSend?.();
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <ChatForm onSubmit={handleSubmit}>
      <StyledTextarea
        value={value}
        onChange={onChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        disabled={disabled}
      />

      <SendButton type="submit" disabled={disabled || !value?.trim()}>
        전송
      </SendButton>
    </ChatForm>
  );
};

export default ChatInput;
