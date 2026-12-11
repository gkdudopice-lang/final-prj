import React from "react";
import styled from "styled-components";

const HomeContainer = styled.div`
  width: 100%;
  min-height: 500px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 20px;
`;

const Title = styled.h1`
  font-size: 32px;
  color: var(--text);
`;

const Description = styled.p`
  font-size: 16px;
  color: var(--text-2);
`;

function Home() {
  return (
    <HomeContainer>
      <Title>RAG-AI 메인 페이지</Title>
      <Description>
        AI와 함께하는 새로운 채팅 게임에 오신 것을 환영합니다.
      </Description>
    </HomeContainer>
  );
}

export default Home;
