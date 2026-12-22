import React from "react";
import styled from "styled-components";

import PageShell from "./pagedesign/PageShell";
import Panel from "./pagedesign/Panel";
import SectionTitle from "./pagedesign/SectionTitle";
import Divider from "./pagedesign/Divider";
import Btn from "./Btn";

/* 로그인·회원가입이 함께 쓰는 틀
   메인의 PageShell / Panel / SectionTitle / Divider 를 그대로 조립한 것 */

const Center = styled.div`
  width: 100%;
  min-height: 100vh;
  box-sizing: border-box;

  display: flex;
  align-items: center;
  justify-content: center;

  padding: 40px 16px;
`;

const Box = styled(Panel)`
  width: 100%;
  max-width: 440px;
  padding: 44px 36px 32px;

  .auth-title {
    display: flex;
    justify-content: center;
  }

  .auth-sub {
    margin: 8px 0 0;
    text-align: center;
    color: var(--text-2);
    font-size: 14px;
  }

  .auth-error {
    margin: 0 0 12px;
    color: var(--danger);
    font-size: 13px;
  }

  /* 공통 Btn 을 가로로 꽉 채움 */
  .auth-submit button {
    width: 100%;
    padding: 13px 20px;
  }

  .auth-footer {
    margin-top: 22px;
    text-align: center;
    color: var(--text-2);
    font-size: 14px;
  }

  .auth-footer a {
    margin-left: 6px;
    font-weight: 700;
    text-decoration: underline;
  }

  @media (max-width: 480px) {
    padding: 40px 22px 26px;
  }
`;

export default function AuthLayout({
  title,
  subtitle,
  onSubmit,
  error,
  submitText,
  loading,
  footer,
  children,
}) {
  return (
    <PageShell>
      <Center>
        <Box cornerSize={36}>
          <div className="auth-title">
            <SectionTitle title={title} />
          </div>
          {subtitle && <p className="auth-sub">{subtitle}</p>}
          <Divider />

          <form onSubmit={onSubmit} noValidate>
            {children}

            {error && (
              <p className="auth-error" role="alert">
                {error}
              </p>
            )}

            <div className="auth-submit">
              <Btn type="submit" disabled={loading}>
                {loading ? "처리 중..." : submitText}
              </Btn>
            </div>
          </form>

          {footer && <div className="auth-footer">{footer}</div>}
        </Box>
      </Center>
    </PageShell>
  );
}
