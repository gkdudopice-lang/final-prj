import React from "react";
import styled from "styled-components";

const Line = styled.div`
  width: 100%;
  height: 32px;
  flex-shrink: 0;
  background: var(--text-2);
  mask: var(--ornament) center / contain no-repeat;
`;

export default function Divider() {
  return <Line aria-hidden="true" />;
}
