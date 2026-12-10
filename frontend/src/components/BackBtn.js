import React from "react";
import { useNavigate } from "react-router-dom";
import styled from "styled-components";

/* ───────── 스타일 컴포넌트 ───────── */
const StyledButton = styled.button`
  background: none;
  border: none;

  font-size: 22px;
  font-weight: 700;

  cursor: pointer;
  color: var(--text-2);

  padding: 4px 8px;

  display: flex;
  align-items: center;
  justify-content: center;

  transition: color 0.2s ease-in-out;

  &:hover {
    color: var(--primary-hover);
  }
`;

/* ───────── BackBtn 컴포넌트 ───────── */
const BackBtn = ({ to, onClick }) => {
  const navigate = useNavigate();

  const handleClick = () => {
    if (onClick) {
      onClick();
    } else if (to) {
      navigate(to);
    } else {
      navigate(-1);
    }
  };

  return (
    <StyledButton onClick={handleClick} aria-label="뒤로 가기" type="button">
      〈
    </StyledButton>
  );
};

export default BackBtn;
