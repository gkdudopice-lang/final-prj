import React from "react";
import styled from "styled-components";
import PanelCorners from "./PanelCorners";

const Frame = styled.div`
  position: relative;
  isolation: isolate;
  min-width: 0;
  border: 1px solid var(--border-strong);
  border-radius: 8px;

  background:
    var(--texture),
    linear-gradient(145deg, var(--surface-2), var(--surface) 40%, var(--bg));

  box-shadow:
    inset 0 0 0 2px var(--bg),
    inset 0 0 0 3px var(--border-strong),
    inset 0 0 0 5px var(--surface),
    inset 0 0 40px var(--shadow),
    0 5px 15px var(--shadow);
`;

export default function Panel({
  children,
  className,
  as = "div",
  cornerSize = 48,
  ...props
}) {
  return (
    <Frame as={as} className={className} {...props}>
      <PanelCorners size={cornerSize} />
      {children}
    </Frame>
  );
}
