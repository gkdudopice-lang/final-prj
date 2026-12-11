import React from "react";
import styled from "styled-components";
import Input from "./Input";

/* 라벨 + 공통 Input + 안내/에러 문구 한 묶음
   <label> 이 감싸고 있어서 라벨을 눌러도 입력칸에 커서가 간다 */

const Wrapper = styled.label`
  display: block;
  margin-bottom: 18px;

  .field-label {
    display: block;
    margin-bottom: 6px;
    color: var(--text-2);
    font-size: 13px;
    font-weight: 600;
  }

  .field-msg {
    margin: 6px 0 0;
    font-size: 12px;
    color: var(--text-3);
  }

  .field-msg.error {
    color: var(--danger);
  }
`;

export default function Field({ label, error, hint, ...inputProps }) {
  const msg = error || hint;

  return (
    <Wrapper>
      <span className="field-label">{label}</span>
      <Input {...inputProps} />
      {msg && <p className={`field-msg ${error ? "error" : ""}`}>{msg}</p>}
    </Wrapper>
  );
}
