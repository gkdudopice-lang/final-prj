
import React from "react";
import styled from "styled-components";

import Avatar from "../components/Avatar";
import Btn from "../components/Btn";
import Input from "../components/Input";

/* ========================================
   마이페이지 스타일
======================================== */

const MyPageContainer = styled.div`
  --corner: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cg fill='none' stroke='black' stroke-width='1.5' stroke-linecap='round'%3E%3Cpath d='M2 62V12Q2 2 12 2H62'/%3E%3Cpath d='M7 47V17Q7 7 17 7H47'/%3E%3Cpath d='M3 36C23 28 6 10 26 5C39 2 36 16 26 14C17 12 22 6 27 9'/%3E%3Cpath d='M36 3C28 23 10 6 5 26C2 39 16 36 14 26C12 17 6 22 9 27'/%3E%3Cpath d='M8 8Q31 15 20 20Q15 31 8 8Z'/%3E%3Cpath d='M18 18Q35 24 43 12M18 18Q24 35 12 43'/%3E%3C/g%3E%3C/svg%3E");

  --ornament: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 180 40'%3E%3Cg fill='none' stroke='black' stroke-width='1.5'%3E%3Cpath d='M90 3L104 20L90 37L76 20Z'/%3E%3Cpath d='M90 10L98 20L90 30L82 20Z'/%3E%3Cpath d='M76 20C50 -10 40 25 65 18M76 20C50 50 40 15 65 22M104 20C130 -10 140 25 115 18M104 20C130 50 140 15 115 22M10 20H45M135 20H170'/%3E%3C/g%3E%3C/svg%3E");

  --texture: repeating-linear-gradient(
    45deg,
    color-mix(in srgb, var(--text) 2%, transparent) 0px,
    color-mix(in srgb, var(--text) 2%, transparent) 1px,
    transparent 1px,
    transparent 4px
  );

  /* 반응형 크기 변수 */

  --page-padding: 10px;
  --page-gap: 14px;
  --avatar-size: 244px;
  --edit-size: 58px;
  --panel-padding: 40px;

  --header-height: clamp(60px, 8.5vh, 100px);

  width: 100%;
  min-width: 0;

  min-height: 100vh;
  min-height: 100dvh;

  display: flex;
  flex-direction: column;

  gap: var(--page-gap);
  padding: var(--page-padding);

  box-sizing: border-box;

  color: var(--text);

  font-family: "Noto Sans KR", "Malgun Gothic", sans-serif;

  background:
    radial-gradient(
      ellipse at 50% 0%,
      color-mix(in srgb, var(--primary) 25%, transparent),
      transparent 65%
    ),
    var(--texture),
    var(--bg);

  /* ========================================
     공통 패널 디자인
  ======================================== */

  .mypage-panel-style {
    position: relative;
    isolation: isolate;

    min-width: 0;

    border: 1px solid var(--border-strong);
    border-radius: 8px;

    background:
      var(--texture),
      linear-gradient(
        145deg,
        var(--surface-2),
        var(--surface) 40%,
        var(--bg)
      );

    box-shadow:
      inset 0 0 0 2px var(--bg),
      inset 0 0 0 3px var(--border-strong),
      inset 0 0 0 5px var(--surface),
      inset 0 0 40px var(--shadow),
      0 5px 15px var(--shadow);
  }

  /* 앤티크 모서리 장식 */

  .mypage-corner {
    position: absolute;

    width: 48px;
    height: 48px;

    z-index: 2;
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

  /* ========================================
     헤더 및 푸터
  ======================================== */

  .mypage-header,
  .mypage-footer {
    flex: 0 0 var(--header-height);

    width: 100%;
    height: var(--header-height);

    background:
      var(--texture),
      linear-gradient(
        180deg,
        var(--surface),
        var(--bg)
      );
  }

  .mypage-header .mypage-corner,
  .mypage-footer .mypage-corner {
    width: 40px;
    height: 40px;
  }

  /* ========================================
     메인 영역
  ======================================== */

  .mypage-main {
    flex: 1 0 auto;

    display: flex;
    flex-direction: column;

    min-width: 0;

    padding:
      clamp(16px, 2.8vh, 30px)
      clamp(16px, 2.8vw, 40px);
  }

  /* 페이지 제목 */

  .mypage-title-area {
    position: relative;

    display: flex;
    align-items: center;

    flex-shrink: 0;

    gap: 14px;
    padding-bottom: 26px;

    background:
      linear-gradient(
        90deg,
        transparent,
        var(--border-strong),
        var(--text-2),
        var(--border-strong),
        transparent
      ) center bottom / 100% 1px no-repeat;
  }

  .mypage-title {
    margin: 0;

    color: var(--text);

    font-family: "Noto Serif KR", "Batang", serif;
    font-size: clamp(25px, 2.15vw, 34px);
    font-weight: 700;

    letter-spacing: -0.8px;

    text-shadow: 0 2px 3px var(--shadow);
  }

  .mypage-title-icon {
    flex-shrink: 0;

    color: var(--text);

    filter: drop-shadow(0 2px 2px var(--shadow));
  }

  .mypage-title-area::after {
    content: "";

    position: absolute;

    left: 50%;
    bottom: 0;

    width: 180px;
    height: 40px;

    transform: translate(-50%, 50%);

    background: var(--text-2);

    mask: var(--ornament) center / contain no-repeat;

    pointer-events: none;
  }

  /* ========================================
     프로필 패널
  ======================================== */

  .mypage-content {
    flex: 1 0 auto;

    display: flex;
    align-items: center;
    justify-content: center;

    min-width: 0;

    padding: clamp(24px, 4vh, 48px) 0;
  }

  .mypage-panel {
    width: 76%;
    max-width: 1100px;
    min-width: 0;

    min-height: 340px;

    display: grid;

    grid-template-columns:
      minmax(0, 1fr)
      minmax(0, 1.5fr);

    align-items: center;

    padding: var(--panel-padding);
  }

  /* ========================================
     프로필 이미지 영역
  ======================================== */

  .mypage-avatar-area {
    display: flex;
    align-items: center;
    justify-content: center;

    min-width: 0;

    padding: 20px;
  }

  .mypage-avatar-frame {
    position: relative;

    width: var(--avatar-size);
    max-width: 100%;

    aspect-ratio: 1 / 1;

    flex-shrink: 0;

    display: flex;
    align-items: center;
    justify-content: center;

    padding: 10px;

    border: 2px solid var(--text-2);
    border-radius: 50%;

    background:
      var(--texture),
      radial-gradient(
        circle at center,
        var(--surface-2),
        var(--bg)
      );

    box-shadow:
      inset 0 0 0 3px var(--bg),
      inset 0 0 0 4px var(--border-strong),
      0 6px 18px var(--shadow);
  }

  .mypage-avatar-image {
    position: relative;

    width: 100%;
    height: 100%;

    min-width: 0;

    overflow: hidden;

    border: 1px solid var(--border-strong);
    border-radius: 50%;

    background:
      radial-gradient(
        circle at 40% 25%,
        var(--surface-2),
        var(--surface),
        var(--bg)
      );
  }

  /* 공통 Avatar 스타일 */

  .mypage-avatar-image > div:first-child {
    width: 100%;
    height: 100%;

    border: none;
    border-radius: 50%;

    background: transparent;
  }

  .mypage-avatar-image img {
    display: block;

    width: 100%;
    height: 100%;

    object-fit: cover;
  }

  /* 기본 사용자 실루엣 */

  .mypage-default-avatar {
    position: absolute;
    inset: 0;

    display: flex;
    align-items: center;
    justify-content: center;

    color: var(--text-2);

    background:
      radial-gradient(
        circle at 40% 25%,
        var(--surface-2),
        var(--surface),
        var(--bg)
      );

    pointer-events: none;
  }

  .mypage-default-avatar svg {
    width: 72%;
    height: 72%;

    filter: drop-shadow(0 3px 4px var(--shadow));
  }

  /* ========================================
     프로필 수정 버튼
  ======================================== */

  .mypage-edit-button {
    position: absolute;

    right: 0;
    bottom: 0;

    z-index: 3;
  }

  .mypage-edit-button button {
    display: flex;
    align-items: center;
    justify-content: center;

    width: var(--edit-size);
    height: var(--edit-size);

    padding: 0;

    border: 2px solid var(--text-2);
    border-radius: 50%;

    color: var(--text);

    background:
      radial-gradient(
        circle at 35% 20%,
        var(--primary-hover),
        var(--primary),
        var(--primary-soft)
      );

    box-shadow:
      inset 0 0 0 3px var(--bg),
      inset 0 0 0 4px var(--border-strong),
      0 4px 10px var(--shadow);

    transition:
      transform 0.2s ease,
      filter 0.2s ease;
  }

  .mypage-edit-button button:disabled {
    opacity: 1;

    cursor: not-allowed;
  }

  .mypage-edit-button button:not(:disabled):hover {
    filter: brightness(1.15);

    transform: translateY(-2px);
  }

  .mypage-edit-button svg {
    width: 43%;
    height: 43%;
  }

  .mypage-sr-only {
    position: absolute;

    width: 1px;
    height: 1px;

    padding: 0;
    margin: -1px;

    overflow: hidden;

    clip-path: inset(50%);

    white-space: nowrap;
    border: 0;
  }

  /* ========================================
     사용자 정보 영역
  ======================================== */

  .mypage-info {
    position: relative;

    display: flex;
    flex-direction: column;
    justify-content: center;

    min-width: 0;

    gap: 34px;

    padding:
      20px
      clamp(20px, 2.8vw, 40px);

    border-left: 1px solid var(--border-strong);
  }

  /* 중앙 세로 구분선 */

  .mypage-info::before {
    content: "";

    position: absolute;

    left: -1px;
    top: 0;
    bottom: 0;

    width: 1px;

    background:
      linear-gradient(
        180deg,
        transparent,
        var(--border-strong),
        var(--text-2),
        var(--border-strong),
        transparent
      );

    pointer-events: none;
  }

  .mypage-info::after {
    content: "";

    position: absolute;

    left: -1px;
    top: 50%;

    width: 12px;
    height: 12px;

    transform:
      translate(-50%, -50%)
      rotate(45deg);

    border: 1px solid var(--text-2);

    background: var(--surface);

    box-shadow:
      inset 0 0 0 2px var(--bg),
      0 0 6px var(--shadow);

    pointer-events: none;
  }

  /* 아이디 및 닉네임 */

  .mypage-field {
    display: flex;
    flex-direction: column;

    width: 100%;
    min-width: 0;

    gap: 13px;
  }

  .mypage-field-title {
    display: flex;
    align-items: center;

    gap: 10px;
    margin: 0;

    color: var(--text);

    font-family: "Noto Serif KR", "Batang", serif;
    font-size: clamp(18px, 1.5vw, 23px);
    font-weight: 700;

    letter-spacing: 0.3px;

    text-shadow: 0 2px 3px var(--shadow);
  }

  .mypage-field-title svg {
    flex-shrink: 0;

    width: 25px;
    height: 25px;

    color: var(--text-2);

    filter: drop-shadow(0 2px 2px var(--shadow));
  }

  /* ========================================
     앤티크 입력창
  ======================================== */

  .mypage-input-frame {
    position: relative;

    display: block;

    min-width: 0;
    width: 100%;

    padding: 1px;

    background: var(--border-strong);

    clip-path: polygon(
      10px 0,
      calc(100% - 10px) 0,
      100% 10px,
      100% calc(100% - 10px),
      calc(100% - 10px) 100%,
      10px 100%,
      0 calc(100% - 10px),
      0 10px
    );
  }

  .mypage-input-inner {
    position: relative;

    display: block;

    width: 100%;
    min-width: 0;

    padding: 5px;

    background:
      var(--texture),
      linear-gradient(
        180deg,
        var(--surface),
        var(--bg)
      );

    clip-path: polygon(
      9px 0,
      calc(100% - 9px) 0,
      100% 9px,
      100% calc(100% - 9px),
      calc(100% - 9px) 100%,
      9px 100%,
      0 calc(100% - 9px),
      0 9px
    );
  }

  .mypage-input-inner::before {
    content: "";

    position: absolute;
    inset: 3px;

    border: 1px solid var(--border);

    clip-path: polygon(
      7px 0,
      calc(100% - 7px) 0,
      100% 7px,
      100% calc(100% - 7px),
      calc(100% - 7px) 100%,
      7px 100%,
      0 calc(100% - 7px),
      0 7px
    );

    pointer-events: none;
  }

  /* 공통 Input 스타일 */

  .mypage-field input {
    display: block;

    width: 100%;
    min-width: 0;
    min-height: 52px;

    padding: 12px 17px;

    border: none;
    border-radius: 0;

    outline: none;

    background: transparent;

    color: var(--text);

    font-family: "Noto Sans KR", "Malgun Gothic", sans-serif;
    font-size: clamp(15px, 1.2vw, 18px);
    font-weight: 500;

    letter-spacing: 0.5px;

    box-shadow: none;

    text-overflow: ellipsis;
  }

  .mypage-field input::placeholder {
    color: var(--text-3);

    opacity: 1;
  }

  .mypage-field input:disabled {
    opacity: 1;

    color: var(--text);

    background: transparent;

    -webkit-text-fill-color: var(--text);

    cursor: default;
  }

  .mypage-field input:disabled::placeholder {
    color: var(--text-3);

    -webkit-text-fill-color: var(--text-3);

    opacity: 1;
  }

  /* ========================================
     STEP 06. 반응형 레이아웃
  ======================================== */

  /* 대형 데스크톱 */

  @media (min-width: 1600px) {
    --avatar-size: 260px;
    --panel-padding: 48px;

    .mypage-panel {
      max-width: 1200px;
      min-height: 380px;
    }
  }

  /* 일반 노트북 */

  @media (max-width: 1250px) {
    --avatar-size: 210px;
    --edit-size: 52px;
    --panel-padding: 32px;

    .mypage-panel {
      width: 86%;
    }

    .mypage-avatar-area {
      padding: 16px;
    }
  }

  /* 작은 노트북 및 가로형 태블릿 */

  @media (max-width: 1099px) {
    --avatar-size: 190px;
    --edit-size: 48px;
    --panel-padding: 28px;

    .mypage-panel {
      width: 95%;
    }

    .mypage-info {
      gap: 28px;
      padding: 20px 24px;
    }
  }

  /* 높이가 낮은 데스크톱 및 노트북 */

  @media (min-width: 901px) and (max-height: 800px) {
    .mypage-main {
      padding-top: 16px;
      padding-bottom: 16px;
    }

    .mypage-title-area {
      padding-bottom: 22px;
    }

    .mypage-content {
      padding: 26px 0;
    }

    .mypage-panel {
      min-height: 310px;

      padding-top: 26px;
      padding-bottom: 26px;
    }

    .mypage-avatar-area {
      padding-top: 8px;
      padding-bottom: 8px;
    }

    .mypage-info {
      gap: 24px;

      padding-top: 12px;
      padding-bottom: 12px;
    }

    .mypage-field {
      gap: 10px;
    }
  }

  /* 세로형 태블릿 */

  @media (max-width: 900px) {
    --avatar-size: 210px;
    --edit-size: 52px;
    --panel-padding: 30px;

    .mypage-panel {
      width: 90%;
      max-width: 620px;

      min-height: 0;

      grid-template-columns: minmax(0, 1fr);
    }

    .mypage-avatar-area {
      padding: 16px 0 32px;
    }

    .mypage-info {
      gap: 28px;

      padding: 30px 12px 12px;

      border-left: none;
      border-top: 1px solid var(--border-strong);
    }

    /* 세로 구분선을 가로 구분선으로 변경 */

    .mypage-info::before {
      top: -1px;
      bottom: auto;
      left: 0;

      width: 100%;
      height: 1px;

      background:
        linear-gradient(
          90deg,
          transparent,
          var(--border-strong),
          var(--text-2),
          var(--border-strong),
          transparent
        );
    }

    .mypage-info::after {
      top: -1px;
      left: 50%;
    }
  }

  /* 모바일 */

  @media (max-width: 700px) {
    --page-padding: 8px;
    --page-gap: 10px;

    --header-height: 60px;

    --avatar-size: 200px;
    --edit-size: 48px;
    --panel-padding: 20px;

    .mypage-main {
      padding: 20px 12px;
    }

    .mypage-title-area {
      gap: 10px;

      padding-bottom: 22px;
    }

    .mypage-title {
      font-size: 22px;
    }

    .mypage-title-icon {
      width: 30px;
      height: 30px;
    }

    .mypage-title-area::after {
      width: 140px;
      height: 32px;
    }

    .mypage-content {
      padding: 24px 0;
    }

    .mypage-panel {
      width: 100%;
    }

    .mypage-panel .mypage-corner {
      width: 36px;
      height: 36px;
    }

    .mypage-avatar-area {
      padding: 20px 0 30px;
    }

    .mypage-info {
      gap: 24px;

      padding: 28px 0 12px;
    }

    .mypage-field {
      gap: 10px;
    }

    .mypage-field-title {
      font-size: 18px;
    }

    .mypage-field-title svg {
      width: 22px;
      height: 22px;
    }

    .mypage-field input {
      min-height: 46px;

      padding: 10px 14px;

      font-size: 15px;
    }
  }

  /* 작은 모바일 */

  @media (max-width: 360px) {
    --avatar-size: 170px;
    --edit-size: 44px;
    --panel-padding: 16px;

    .mypage-main {
      padding: 16px 8px;
    }

    .mypage-avatar-frame {
      padding: 8px;
    }

    .mypage-info {
      gap: 20px;
    }

    .mypage-field input {
      padding: 10px 12px;
    }
  }

  /* 애니메이션 최소화 설정 */

  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      animation: none !important;
      transition: none !important;
    }
  }
`;

/* ========================================
   앤티크 모서리 장식
======================================== */

function PanelCorners() {
  return (
    <>
      <span
        className="mypage-corner top-left"
        aria-hidden="true"
      />

      <span
        className="mypage-corner top-right"
        aria-hidden="true"
      />

      <span
        className="mypage-corner bottom-left"
        aria-hidden="true"
      />

      <span
        className="mypage-corner bottom-right"
        aria-hidden="true"
      />
    </>
  );
}

/* ========================================
   사용자 아이콘
======================================== */

function UserIcon({ size = 38 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="mypage-title-icon"
      aria-hidden="true"
    >
      <circle cx="12" cy="7" r="4" />

      <path d="M4 22v-3a8 8 0 0 1 16 0v3z" />
    </svg>
  );
}

/* ========================================
   기본 프로필 이미지 아이콘
======================================== */

function DefaultAvatarIcon() {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="currentColor"
      aria-hidden="true"
    >
      <circle cx="50" cy="29" r="19" />

      <path
        d="
          M14 91
          V77
          C14 57 30 49 50 49
          C70 49 86 57 86 77
          V91
          Z
        "
      />
    </svg>
  );
}

/* ========================================
   프로필 수정 연필 아이콘
======================================== */

function PencilIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15 4l5 5" />

      <path
        d="
          M4 15
          L16 3
          A2 2 0 0 1 19 3
          L21 5
          A2 2 0 0 1 21 8
          L9 20
          L3 21
          Z
        "
      />

      <path d="M4 15l5 5" />
    </svg>
  );
}

/* ========================================
   아이디 및 닉네임 아이콘
======================================== */

function FieldIcon({ type }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {type === "id" ? (
        <>
          <circle cx="12" cy="7" r="4" />

          <path d="M4 21v-3a8 8 0 0 1 16 0v3z" />
        </>
      ) : (
        <>
          <rect
            x="2"
            y="4"
            width="20"
            height="16"
            rx="2"
          />

          <circle cx="8" cy="10" r="2.5" />

          <path d="M4.5 16c0-4 7-4 7 0" />

          <path d="M14 9h5M14 13h5M14 17h3" />
        </>
      )}
    </svg>
  );
}

/* ========================================
   사용자 정보 표시 영역
======================================== */

function ProfileField({
  title,
  name,
  value,
  iconType,
}) {
  return (
    <label className="mypage-field">

      <span className="mypage-field-title">

        <FieldIcon type={iconType} />

        {title}

      </span>

      <span className="mypage-input-frame">

        <span className="mypage-input-inner">

          <Input
            name={name}
            value={value}
            placeholder={title}
            disabled
          />

        </span>

      </span>

    </label>
  );
}

/* ========================================
   마이페이지
======================================== */

function MyPage({
  userId = "",
  nickname = "",
  profileImage = "",
}) {
  return (
    <MyPageContainer className="mypage">

      {/* 헤더 */}

      <header className="mypage-header mypage-panel-style">
        <PanelCorners />
      </header>

      {/* 메인 영역 */}

      <main className="mypage-main">

        {/* 페이지 제목 */}

        <div className="mypage-title-area">

          <UserIcon />

          <h1 className="mypage-title">
            마이페이지
          </h1>

        </div>

        {/* 프로필 영역 */}

        <div className="mypage-content">

          <section
            className="mypage-panel mypage-panel-style"
            aria-label="사용자 프로필"
          >

            <PanelCorners />

            {/* 프로필 이미지 영역 */}

            <div className="mypage-avatar-area">

              <div className="mypage-avatar-frame">

                <div className="mypage-avatar-image">

                  <Avatar
                    src={profileImage}
                    name={nickname || "사용자"}
                    size={220}
                  />

                  {!profileImage && (
                    <div className="mypage-default-avatar">

                      <DefaultAvatarIcon />

                    </div>
                  )}

                </div>

                {/* 프로필 수정 버튼 */}

                <div className="mypage-edit-button">

                  <Btn disabled>

                    <PencilIcon />

                    <span className="mypage-sr-only">
                      프로필 이미지 수정
                    </span>

                  </Btn>

                </div>

              </div>

            </div>

            {/* 사용자 정보 영역 */}

            <div className="mypage-info">

              <ProfileField
                title="아이디"
                name="userId"
                value={userId}
                iconType="id"
              />

              <ProfileField
                title="닉네임"
                name="nickname"
                value={nickname}
                iconType="nickname"
              />

            </div>

          </section>

        </div>

      </main>

      {/* 푸터 */}

      <footer className="mypage-footer mypage-panel-style">
        <PanelCorners />
      </footer>

    </MyPageContainer>
  );
}

export default MyPage;
