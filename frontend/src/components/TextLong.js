import React from "react";
import styled from "styled-components";

const StyledTextarea = styled.textarea`
  width: 100%;
  min-height: 120px;
  padding: 12px 14px;

  border: 1px solid var(--border);
  border-radius: 8px;

  background-color: var(--surface);
  color: var(--text);

  font-size: 14px;
  font-family: inherit;
  line-height: 1.5;

  resize: vertical;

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

const TextLong = ({
  value,
  onChange,
  placeholder = "",
  name,
  rows = 4,
  disabled = false,
}) => {
  return (
    <StyledTextarea
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      name={name}
      rows={rows}
      disabled={disabled}
    />
  );
};

export default TextLong;
