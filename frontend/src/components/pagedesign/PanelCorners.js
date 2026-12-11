import React from "react";
import styled from "styled-components";

const CornerGroup = styled.div`
  .corner {
    position: absolute;
    width: ${({ $size }) => $size}px;
    height: ${({ $size }) => $size}px;
    z-index: 3;
    pointer-events: none;
    background: var(--text-2);
    mask: var(--corner) center / contain no-repeat;
  }

  .top-left {
    top: 4px;
    left: 4px;
  }

  .top-right {
    top: 4px;
    right: 4px;
    transform: scaleX(-1);
  }

  .bottom-left {
    bottom: 4px;
    left: 4px;
    transform: scaleY(-1);
  }

  .bottom-right {
    bottom: 4px;
    right: 4px;
    transform: scale(-1);
  }
`;

export default function PanelCorners({ size = 48 }) {
  return (
    <CornerGroup $size={size}>
      <span className="corner top-left" />
      <span className="corner top-right" />
      <span className="corner bottom-left" />
      <span className="corner bottom-right" />
    </CornerGroup>
  );
}
