import React from "react";
import styled from "styled-components";

const StyledInput = styled.input`
  width: 100%;
  padding: 12px 14px;

  border: 1px solid var(--border);
  border-radius: 8px;

  background-color: var(--surface);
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
    cursor: not-allowed;
  }
`;

const Input = ({
  type = "text",
  value,
  onChange,
  placeholder = "",
  name,
  disabled = false,
  ...inputProps
}) => {
  return (
    <StyledInput
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      name={name}
      disabled={disabled}
      {...inputProps}
    />
  );
};

export default Input;
