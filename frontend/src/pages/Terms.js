import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import styled from "styled-components";

import PageShell from "../components/pagedesign/PageShell";
import Panel from "../components/pagedesign/Panel";
import SectionTitle from "../components/pagedesign/SectionTitle";
import Divider from "../components/pagedesign/Divider";

const TermsContainer = styled.div`
  width: 100%;
  max-width: 760px;
  margin: 0 auto;
  padding: 48px 20px;

  .terms-panel {
    padding: 36px;
  }

  @media (max-width: 600px) {
    padding: 24px 12px;

    .terms-panel {
      padding: 24px 18px;
    }
  }
`;

const TermsDivider = styled.div`
  margin-bottom: 20px;
  margin-top: 20px;
`;

const Intro = styled.p`
  margin: 18px 0 24px;
  color: var(--text-2);
  text-align: center;
  line-height: 1.7;
`;

const AllCheck = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 18px;
  margin: 24px 0;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface-2);

  label {
    display: flex;
    align-items: center;
    gap: 10px;
    cursor: pointer;
    color: var(--text);
  }

  span {
    padding-left: 27px;
    color: var(--text-3);
    font-size: 0.85rem;
  }

  input {
    accent-color: var(--primary);
    width: 17px;
    height: 17px;
  }
`;

const TermsList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const TermsItem = styled.section`
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
`;

const TermsHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px;

  label {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    color: var(--text);
    cursor: pointer;
  }

  input {
    flex-shrink: 0;
    width: 17px;
    height: 17px;
    accent-color: var(--primary);
  }

  strong {
    line-height: 1.5;
  }

  @media (max-width: 480px) {
    align-items: flex-start;
    flex-direction: column;
  }
`;

const ToggleButton = styled.button`
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border: 1px solid var(--border);
  border-radius: 5px;
  background: var(--surface-2);
  color: var(--text-2);
  font-size: 0.85rem;

  &:hover {
    border-color: var(--primary-hover);
    color: var(--text);
  }
`;

const Summary = styled.p`
  margin: 0;
  padding: 0 16px 16px 43px;
  color: var(--text-3);
  font-size: 0.9rem;
  line-height: 1.6;
`;

const TermsContent = styled.div`
  padding: 20px 18px;
  border-top: 1px solid var(--border-soft);
  background: var(--surface-2);
`;

const ContentSection = styled.section`
  & + & {
    margin-top: 20px;
  }

  h4 {
    margin: 0 0 8px;
    color: var(--text);
    font-size: 0.95rem;
  }

  p {
    margin: 0;
    color: var(--text-2);
    font-size: 0.9rem;
    line-height: 1.8;
    white-space: pre-line;
    word-break: keep-all;
  }
`;

const Notice = styled.p`
  margin: 20px 0;
  color: var(--text-3);
  font-size: 0.85rem;
  line-height: 1.6;
  text-align: center;
`;

const AgreeButton = styled.button`
  width: 100%;
  min-height: 48px;
  border: 1px solid var(--border-strong);
  border-radius: 6px;
  background: var(--primary);
  color: var(--text);
  font-weight: 600;
  transition: background 0.2s ease;

  &:hover:not(:disabled) {
    background: var(--primary-hover);
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }
`;

const TERMS_LIST = [
  {
    id: "service",
    title: "[필수] 서비스 이용약관",
    summary: "추리 게임 서비스 이용 및 기본 이용 규칙에 관한 안내",
    contents: [
      {
        heading: "제1조 서비스의 목적",
        text: "본 서비스는 사용자가 게임에 참여하고, 다른 사용자와 소통하며, AI 에이전트와의 대화를 통해 추리 게임을 즐길 수 있도록 제공하는 서비스입니다.",
      },
      {
        heading: "제2조 서비스 이용",
        text: "사용자는 회원가입 후 서비스를 이용할 수 있습니다. 서비스의 원활한 운영을 위해 일부 기능이나 내용은 운영 상황에 따라 변경될 수 있습니다.",
      },
      {
        heading: "제3조 기본 이용 규칙",
        text: "① 다른 사용자에게 욕설, 비방, 모욕 등 불쾌감을 주는 행위를 해서는 안 됩니다.\n② 다른 사용자의 정상적인 게임 진행을 고의로 방해해서는 안 됩니다.\n③ 다른 사용자의 계정이나 개인정보를 무단으로 사용해서는 안 됩니다.\n④ 서비스의 정상적인 운영을 방해하는 행위를 해서는 안 됩니다.",
      },
      {
        heading: "제4조 서비스 이용 제한",
        text: "이용자가 본 약관이나 기본 이용 규칙을 위반하는 경우 서비스 이용이 제한될 수 있습니다.",
      },
    ],
  },
  {
    id: "privacy",
    title: "[필수] 개인정보 수집 및 이용 동의",
    summary:
      "회원정보 및 서비스 이용 과정에서 생성되는 데이터의 수집·이용·보관 안내",
    contents: [
      {
        heading: "제1조 수집하는 정보",
        text: "회원가입 시 아이디, 닉네임, 비밀번호를 수집합니다.\n서비스 이용 과정에서는 채팅방 생성 및 참여 정보, AI 에이전트와의 게임 대화 기록, 채팅방 내 메시지, 사용자별 게임 클리어 기록이 생성·저장될 수 있습니다.",
      },
      {
        heading: "제2조 정보의 이용 목적",
        text: "수집 및 생성된 정보는 회원 식별, 서비스 제공과 운영, 채팅 및 게임 기능 제공, 게임 진행 기록 관리, AI 에이전트 학습 및 개선을 위해 이용됩니다.",
      },
      {
        heading: "제3조 정보의 보관 및 파기",
        text: "① 회원정보와 일반적인 서비스 이용 데이터는 회원 탈퇴 시 파기합니다.\n② AI 에이전트와의 대화 기록은 회원 탈퇴 시 개인을 식별할 수 없도록 익명화한 후 AI 에이전트 학습을 위해 보관할 수 있습니다.\n③ 익명화된 AI 대화 기록은 별도의 삭제 요청이 있거나 서비스가 종료될 때까지 보관합니다.",
      },
      {
        heading: "제4조 동의 거부 권리",
        text: "이용자는 개인정보 수집 및 이용에 대한 동의를 거부할 수 있습니다. 다만 필수 항목에 동의하지 않을 경우 회원가입 및 관련 서비스 이용이 제한됩니다.",
      },
    ],
  },
];

function Terms() {
  const navigate = useNavigate();

  const [checkedMap, setCheckedMap] = useState({
    service: false,
    privacy: false,
  });
  const [expandedMap, setExpandedMap] = useState({
    service: true,
    privacy: false,
  });

  const allChecked = TERMS_LIST.every((term) => checkedMap[term.id]);

  const handleAllCheck = (checked) => {
    const next = {};
    TERMS_LIST.forEach((term) => {
      next[term.id] = checked;
    });
    setCheckedMap(next);
  };

  const handleCheck = (id, checked) => {
    setCheckedMap((prev) => ({
      ...prev,
      [id]: checked,
    }));
  };

  const handleExpand = (id) => {
    setExpandedMap((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleAgree = () => {
    if (!allChecked) return;

    navigate("/signup", {
      state: { termsAgreed: true },
    });
  };

  return (
    <PageShell>
      <TermsContainer>
        <Panel className="terms-panel">
          <SectionTitle>Terms</SectionTitle>

          <Intro>
            RAG PLAY 포트폴리오 데모 서비스 이용을 위해
            <br />
            아래 필수 약관을 확인하고 동의해 주세요.
          </Intro>

          <TermsDivider>
            <Divider />
          </TermsDivider>

          <TermsList>
            {TERMS_LIST.map((term) => (
              <TermsItem key={term.id}>
                <TermsHeader>
                  <label>
                    <input
                      type="checkbox"
                      checked={checkedMap[term.id]}
                      onChange={(e) => handleCheck(term.id, e.target.checked)}
                    />
                    <strong>{term.title}</strong>
                  </label>

                  <ToggleButton
                    type="button"
                    onClick={() => handleExpand(term.id)}
                    aria-expanded={expandedMap[term.id]}
                  >
                    {expandedMap[term.id] ? "접기" : "내용 보기"}
                    <span>{expandedMap[term.id] ? "−" : "+"}</span>
                  </ToggleButton>
                </TermsHeader>

                <Summary>{term.summary}</Summary>

                {expandedMap[term.id] && (
                  <TermsContent>
                    {term.contents.map((content, index) => (
                      <ContentSection key={index}>
                        <h4>{content.heading}</h4>
                        <p>{content.text}</p>
                      </ContentSection>
                    ))}
                  </TermsContent>
                )}
              </TermsItem>
            ))}
          </TermsList>

          <TermsDivider>
            <Divider />
          </TermsDivider>

          <Notice>
            모든 항목은 필수 동의 항목입니다. 내용을 확인한 후 동의해 주세요.
          </Notice>

          <AllCheck>
            <label>
              <input
                type="checkbox"
                checked={allChecked}
                onChange={(e) => handleAllCheck(e.target.checked)}
              />
              <strong>전체 약관에 동의합니다.</strong>
            </label>
            <span>아래 필수 항목에 모두 동의합니다.</span>
          </AllCheck>

          <AgreeButton
            type="button"
            disabled={!allChecked}
            onClick={handleAgree}
          >
            회원가입 계속하기
          </AgreeButton>
        </Panel>
      </TermsContainer>
    </PageShell>
  );
}

export default Terms;
