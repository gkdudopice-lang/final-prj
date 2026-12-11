import React from "react";
import styled from "styled-components";
import Input from "./Input";

/* ───────── 스타일 컴포넌트 ───────── */
const Wrapper = styled.label`
  display: block;
  margin-bottom: 18px;
`;

const LabelText = styled.span`
  display: block;
  margin-bottom: 6px;
  color: var(--text-2);
  font-size: 13px;
  font-weight: 600;
`;

const Message = styled.p`
  margin: 6px 0 0;
  font-size: 12px;
  color: ${({ $error }) => ($error ? "var(--danger)" : "var(--text-3)")};
`;

/* ───────── Field 컴포넌트 ─────────
   "라벨 + 공통 Input + 안내/에러 문구"를 한 묶음으로 만든 것.
   <label> 안에 Input이 들어 있어서, 라벨을 눌러도 입력칸에 커서가 간다. */
const Field = ({
  label,
  name,
  type = "text",
  value,
  onChange,
  placeholder,
  error,
  hint,
  disabled,
}) => {
  return (
    <Wrapper>
      <LabelText>{label}</LabelText>

      <Input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        disabled={disabled}
      />

      {error ? (
        <Message $error role="alert">
          {error}
        </Message>
      ) : (
        hint && <Message>{hint}</Message>
      )}
    </Wrapper>
  );
};

export default Field;
