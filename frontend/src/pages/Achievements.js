import React from "react";
import styled from "styled-components";

import Panel from "../components/pagedesign/Panel";
import SectionTitle from "../components/pagedesign/SectionTitle";

// 화면 확인용 예시 데이터
const sampleAchievements = [
  { id: 1, name: "첫 단서", achieved: true },
  { id: 2, name: "사건 기록자", achieved: true },
  { id: 3, name: "길잡이", achieved: false },
  { id: 4, name: "비밀 편지", achieved: false },
  { id: 5, name: "진실의 눈", achieved: false },
  { id: 6, name: "비밀의 열쇠", achieved: true },
  { id: 7, name: "공정한 심판", achieved: false },
  { id: 8, name: "시간의 추적자", achieved: true },
  { id: 9, name: "결정적 증거", achieved: false },
  { id: 10, name: "관찰의 대가", achieved: true },
  { id: 11, name: "암호 해독가", achieved: false },
  { id: 12, name: "목격자", achieved: false },
  { id: 13, name: "기막힌 추리", achieved: true },
  { id: 14, name: "뜻밖의 공범", achieved: false },
  { id: 15, name: "명탐정", achieved: true },
  { id: 16, name: "알리바이", achieved: false },
  { id: 17, name: "사건 해결사", achieved: true },
  { id: 18, name: "마지막 질문", achieved: false },
  { id: 19, name: "숨은 조력자", achieved: false },
  { id: 20, name: "추리의 달인", achieved: false },
  { id: 21, name: "빈틈없는 수사", achieved: false },
  { id: 22, name: "밀실의 비밀", achieved: true },
  { id: 23, name: "뜻밖의 반전", achieved: false },
  { id: 24, name: "사건 종결", achieved: true },
];

const AchievementsSection = styled.section`
  --earned: #efd397;
  --locked: #b0a68d;
  --count: #d4b576;
  --columns: 6;
  --row-height: clamp(78px, 7.2vw, 108px);
  --label-size: clamp(17px, 1.55vw, 22px);
  padding-top: clamp(16px, 2vw, 28px);

  [data-theme="light"] & {
    --earned: #483018;
    --locked: #6f6044;
    --count: #71522c;
  }

  .achievements-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }

  .achievements-count {
    display: flex;
    align-items: baseline;
    gap: 8px;
    color: var(--text-2);
    font-size: clamp(14px, 1.14vw, 17px);
  }

  .achievements-count strong {
    margin-left: 4px;
    color: var(--count);
    font-size: clamp(22px, 1.85vw, 28px);
  }

  .achievements-total {
    font-size: clamp(18px, 1.45vw, 22px);
  }

  .achievements-panel {
    margin-top: clamp(16px, 1.8vw, 26px);
    padding: clamp(21px, 3.55vh, 48px) clamp(22px, 3.25vw, 48px);
  }

  .achievements-list {
    display: grid;
    grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
    grid-auto-rows: minmax(var(--row-height), auto);
    overflow: clip;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .achievements-list li {
    position: relative;
    display: grid;
    place-items: center;
    padding: 8px 2px;
    color: var(--earned);
    font-size: var(--label-size);
    font-weight: 700;
    line-height: 1.55;
    text-align: center;
    word-break: keep-all;
    overflow-wrap: anywhere;
    text-shadow: 0 2px 3px var(--shadow);
  }

  /* 첫 줄의 구분선은 목록 영역 밖에 위치 */
  .achievements-list li::before {
    content: "";
    position: absolute;
    inset: -1px 0 auto;
    height: 1px;
    background: color-mix(in srgb, var(--text-3) 34%, transparent);
  }

  .achievements-list .locked {
    color: var(--locked);
    font-size: calc(var(--label-size) * 1.11);
    font-weight: 400;
    letter-spacing: 0.13em;
    text-indent: 0.13em;
  }

  @media (max-width: 939px) {
    --columns: 4;
    --row-height: clamp(64px, 8.2vw, 82px);

    .achievements-panel {
      margin-top: 14px;
      padding: 22px 16px;
    }
  }

  @media (max-width: 650px) {
    --columns: 3;
    --row-height: clamp(64px, 17vw, 76px);
    --label-size: clamp(14px, 3.8vw, 17px);

    .achievements-header h2 {
      font-size: 22px;
    }

    .achievements-count {
      gap: 6px;
      font-size: 13px;
    }

    .achievements-count strong {
      font-size: 20px;
    }

    .achievements-total {
      font-size: 16px;
    }

    .achievements-panel {
      margin-top: 12px;
      padding: 20px 10px;
    }

    .achievements-panel .corner {
      width: 32px;
      height: 32px;
    }

    .achievements-list li {
      letter-spacing: -0.04em;
    }
  }

  @media (max-width: 369px) {
    --columns: 2;
    --row-height: 52px;
    --label-size: 15px;
  }
`;

function Achievements({ achievements = sampleAchievements }) {
  const achievedCount = achievements.filter((item) => item.achieved).length;

  return (
    <AchievementsSection id="achievements" aria-label="업적 목록">
      <div className="achievements-header">
        <SectionTitle title="업적" />
        <div className="achievements-count" role="status">
          달성 <strong>{achievedCount}</strong> /
          <span className="achievements-total">{achievements.length}</span>
        </div>
      </div>

      <Panel className="achievements-panel">
        <ul className="achievements-list">
          {achievements.map(({ id, name, achieved }) => (
            <li
              key={id}
              className={achieved ? undefined : "locked"}
              aria-label={achieved ? undefined : "미달성 업적"}
            >
              {achieved ? name : "???"}
            </li>
          ))}
        </ul>
      </Panel>
    </AchievementsSection>
  );
}

export default Achievements;
