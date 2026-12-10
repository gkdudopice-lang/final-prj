import React from "react";
import styled from "styled-components";

/* ───────── 스타일 컴포넌트 ───────── */
const StyledButton = styled.button`
  padding: 10px 20px;

  border: none;
  border-radius: 8px;

  background-color: var(--primary);
  color: var(--text);

  font-size: 15px;
  font-weight: 600;

  cursor: pointer;
  transition: background-color 0.2s ease;

  &:hover {
    background-color: var(--primary-hover);
  }

  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
`;

/* ───────── Btn 컴포넌트 ───────── */
const Btn = ({ children, onClick, type = "button", disabled = false }) => {
  return (
    <StyledButton type={type} onClick={onClick} disabled={disabled}>
      {children}
    </StyledButton>
  );
};

export default Btn;
