import React from "react";
import styled from "styled-components";

const Heading = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;

  h2 {
    margin: 0;
    color: var(--text);
    font-family: "Noto Serif KR", "Batang", serif;
    font-size: clamp(25px, 2.15vw, 34px);
    font-weight: 700;
    letter-spacing: -0.8px;
    white-space: nowrap;
    text-shadow: 0 2px 3px var(--shadow);
  }

  svg {
    flex-shrink: 0;
    color: var(--text);
    filter: drop-shadow(0 2px 2px var(--shadow));
  }
`;

export default function SectionTitle({ icon, title, size = 38 }) {
  return (
    <Heading>
      {icon && (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {icon}
        </svg>
      )}
      <h2>{title}</h2>
    </Heading>
  );
}
