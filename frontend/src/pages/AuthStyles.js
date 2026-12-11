import styled from "styled-components";
import { Link } from "react-router-dom";

/* 로그인·회원가입이 함께 쓰는 스타일 모음 */

export const Page = styled.div`
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: var(--bg);
`;

export const Card = styled.form`
  width: 100%;
  max-width: 400px;
  padding: 32px 28px;

  display: flex;
  flex-direction: column;
  gap: 16px;

  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: 16px;
  box-shadow: 0 8px 30px var(--shadow);
`;

export const Title = styled.h1`
  margin: 0 0 8px;
  font-size: 24px;
  text-align: center;
`;

/* label 태그가 글자와 입력창을 감싸면, 글자를 눌러도 입력창에 포커스가 갑니다 */
export const Field = styled.label`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

export const LabelText = styled.span`
  font-size: 14px;
  color: var(--text-2);
`;

export const ErrorText = styled.p`
  margin: 0;
  font-size: 13px;
  color: var(--danger);
`;

/* Btn 컴포넌트를 수정하지 않고, 감싸는 곳에서 가로로 꽉 차게 만듭니다 */
export const ButtonWrap = styled.div`
  margin-top: 8px;

  & > button {
    width: 100%;
  }
`;

export const FooterText = styled.p`
  margin: 0;
  font-size: 14px;
  text-align: center;
  color: var(--text-2);
`;

export const StyledLink = styled(Link)`
  color: var(--link);
  font-weight: 600;
`;
