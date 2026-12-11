import React from "react";
import styled from "styled-components";

const Shell = styled.div`
  --corner: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cg fill='none' stroke='black' stroke-width='1.5' stroke-linecap='round'%3E%3Cpath d='M2 62V12Q2 2 12 2H62'/%3E%3Cpath d='M7 47V17Q7 7 17 7H47'/%3E%3Cpath d='M3 36C23 28 6 10 26 5C39 2 36 16 26 14C17 12 22 6 27 9'/%3E%3Cpath d='M36 3C28 23 10 6 5 26C2 39 16 36 14 26C12 17 6 22 9 27'/%3E%3Cpath d='M8 8Q31 15 20 20Q15 31 8 8Z'/%3E%3Cpath d='M18 18Q35 24 43 12M18 18Q24 35 12 43'/%3E%3C/g%3E%3C/svg%3E");

  --ornament: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 180 40'%3E%3Cg fill='none' stroke='black' stroke-width='1.5'%3E%3Cpath d='M90 3L104 20L90 37L76 20Z'/%3E%3Cpath d='M90 10L98 20L90 30L82 20Z'/%3E%3Cpath d='M76 20C50 -10 40 25 65 18M76 20C50 50 40 15 65 22M104 20C130 -10 140 25 115 18M104 20C130 50 140 15 115 22M10 20H45M135 20H170'/%3E%3C/g%3E%3C/svg%3E");

  --texture: repeating-linear-gradient(
    45deg,
    color-mix(in srgb, var(--text) 2%, transparent) 0px,
    color-mix(in srgb, var(--text) 2%, transparent) 1px,
    transparent 1px,
    transparent 4px
  );

  width: 100%;
  min-width: 0;
  min-height: 100%;
  color: var(--text);

  background:
    radial-gradient(
      ellipse at 50% 0%,
      color-mix(in srgb, var(--primary) 25%, transparent),
      transparent 65%
    ),
    var(--texture), var(--bg);
`;

export default function PageShell({ children, className }) {
  return <Shell className={className}>{children}</Shell>;
}
