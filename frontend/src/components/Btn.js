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
/* className 을 넘겨줘야 styled(Btn) 으로 크기·여백만 바꿔 재사용할 수 있다 */
const Btn = ({
  children,
  onClick,
  type = "button",
  disabled = false,
  className,
}) => {
  return (
    <StyledButton
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={className}
    >
      {children}
    </StyledButton>
  );
};

export default Btn;
