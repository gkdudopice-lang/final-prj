import React from "react";
import styled from "styled-components";

/* ───────── 스타일 컴포넌트 ───────── */

// 화면 전체: 패널을 가운데에 놓는 역할
const Page = styled.div`
  min-height: 100dvh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;

  background:
    radial-gradient(
      ellipse at 50% 0%,
      color-mix(in srgb, var(--primary) 25%, transparent),
      transparent 65%
    ),
    var(--bg);
`;

// 가운데 카드(패널): Home 화면의 이중 테두리 느낌을 그대로 사용
const Panel = styled.section`
  --corner: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cg fill='none' stroke='black' stroke-width='1.5' stroke-linecap='round'%3E%3Cpath d='M2 62V12Q2 2 12 2H62'/%3E%3Cpath d='M7 47V17Q7 7 17 7H47'/%3E%3C/g%3E%3C/svg%3E");

  position: relative;
  width: 100%;
  max-width: 440px;
  padding: 44px 36px 32px;

  border: 1px solid var(--border-strong);
  border-radius: 8px;
  background: linear-gradient(145deg, var(--surface-2), var(--surface) 45%);

  box-shadow:
    inset 0 0 0 2px var(--bg),
    inset 0 0 0 3px var(--border-strong),
    inset 0 0 0 5px var(--surface),
    0 5px 15px var(--shadow);

  /* 네 모서리 장식 (같은 SVG를 뒤집어서 사용) */
  .corner {
    position: absolute;
    width: 36px;
    height: 36px;
    pointer-events: none;
    background: var(--text-2);
    -webkit-mask: var(--corner) center / contain no-repeat;
    mask: var(--corner) center / contain no-repeat;
  }
  .tl {
    top: 4px;
    left: 4px;
  }
  .tr {
    top: 4px;
    right: 4px;
    transform: scaleX(-1);
  }
  .bl {
    bottom: 4px;
    left: 4px;
    transform: scaleY(-1);
  }
  .br {
    bottom: 4px;
    right: 4px;
    transform: scale(-1);
  }

  @media (max-width: 480px) {
    padding: 40px 22px 26px;
  }
`;

const Title = styled.h1`
  margin: 0 0 8px;
  text-align: center;
  color: var(--text);
  font-family: "Noto Serif KR", "Batang", serif;
  font-size: 30px;
  font-weight: 700;
  letter-spacing: -0.8px;
`;

const Subtitle = styled.p`
  margin: 0;
  text-align: center;
  color: var(--text-2);
  font-size: 14px;
  word-break: keep-all;
`;

// 제목 아래 장식 구분선 (가운데 마름모)
const Divider = styled.div`
  position: relative;
  height: 1px;
  margin: 22px 0 26px;
  background: linear-gradient(
    90deg,
    transparent,
    var(--border-strong),
    var(--text-2),
    var(--border-strong),
    transparent
  );

  &::after {
    content: "";
    position: absolute;
    left: 50%;
    top: 50%;
    width: 9px;
    height: 9px;
    background: var(--accent);
    border: 1px solid var(--text-2);
    transform: translate(-50%, -50%) rotate(45deg);
  }
`;

const Footer = styled.div`
  margin-top: 22px;
  text-align: center;
  color: var(--text-2);
  font-size: 14px;

  a {
    margin-left: 6px;
    font-weight: 700;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`;

/* ───────── AuthPanel 컴포넌트 ─────────
   로그인/회원가입이 함께 쓰는 "틀".
   title, subtitle, footer만 바꿔 끼우고, 폼은 children으로 받는다. */
const AuthPanel = ({ title, subtitle, children, footer }) => {
  return (
    <Page>
      <Panel>
        <span className="corner tl" aria-hidden="true" />
        <span className="corner tr" aria-hidden="true" />
        <span className="corner bl" aria-hidden="true" />
        <span className="corner br" aria-hidden="true" />

        <Title>{title}</Title>
        {subtitle && <Subtitle>{subtitle}</Subtitle>}
        <Divider />

        {children}

        {footer && <Footer>{footer}</Footer>}
      </Panel>
    </Page>
  );
};

export default AuthPanel;
