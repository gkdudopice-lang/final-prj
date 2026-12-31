import React from "react";
import { Link } from "react-router-dom";
import styled from "styled-components";
import { SOCIALS, createLoginUrl } from "../utils/socialLogin";

const Wrap = styled.div`
  margin-top: 24px;

  .social-title {
    margin: 0 0 14px;
    font-weight: 700;
  }

  .social-buttons {
    display: flex;
    justify-content: center;
    gap: 18px;
  }

  button {
    width: 48px;
    height: 48px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: none;
    cursor: pointer;
  }

  img {
    display: block;
    width: 100%;
    height: 100%;
  }

  .social-terms {
    margin: 14px 0 0;
    font-size: 12px;
    word-break: keep-all;
  }
`;

// 로그인 화면 아래의 카카오·네이버·구글 버튼
export default function SocialLogin() {
  const handleClick = (provider) => {
    const { name, clientId, redirectUri } = SOCIALS[provider];
    if (!clientId || !redirectUri) {
      alert(`${name} 로그인 설정이 아직 없어요.`);
      return;
    }
    window.location.href = createLoginUrl(provider);
  };

  return (
    <Wrap>
      <p className="social-title">간편 로그인</p>
      <div className="social-buttons">
        {Object.entries(SOCIALS).map(([provider, { name, icon }]) => (
          <button
            key={provider}
            type="button"
            aria-label={`${name} 로그인`}
            onClick={() => handleClick(provider)}
          >
            <img src={icon} alt="" />
          </button>
        ))}
      </div>
      <p className="social-terms">
        처음 로그인하면 약관에 동의하고 가입한 것으로 처리돼요.
        <Link to="/terms">약관 보기</Link>
      </p>
    </Wrap>
  );
}
