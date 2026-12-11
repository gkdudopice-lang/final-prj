import React from "react";
import { Outlet } from "react-router-dom";
import styled from "styled-components";

const Container = styled.div`
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--bg);
`;

const Header = styled.header`
  width: 100%;
  min-height: 80px;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
`;

const Main = styled.main`
  flex: 1;
  width: 100%;
  background: var(--bg);
`;

const Footer = styled.footer`
  width: 100%;
  min-height: 60px;
  background: var(--surface);
  border-top: 1px solid var(--border);
`;

export default function Layout() {
  return (
    <Container>
      <Header />

      <Main>
        <Outlet />
      </Main>

      <Footer />
    </Container>
  );
}
