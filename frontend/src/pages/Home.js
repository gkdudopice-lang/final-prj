import { useEffect, useState } from "react";
import styled from "styled-components";
import Modal from "../components/Modal";
import Btn from "../components/Btn";
import PageShell from "../components/pagedesign/PageShell";
import Panel from "../components/pagedesign/Panel";
import SectionTitle from "../components/pagedesign/SectionTitle";
import Divider from "../components/pagedesign/Divider";
import { useNavigate } from "react-router-dom";
import { createChatRoom, getChatList } from "../api/AxiosApi";

/* ==============================
   디자인
============================== */

const HomeContainer = styled.div`
  width: 100%;
  min-height: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 10px;
  color: var(--text);
  font-family: "Noto Sans KR", "Malgun Gothic", sans-serif;

  .home-layout {
    flex: 1;
    min-width: 0;
    min-height: 0;
    display: grid;
    grid-template-columns: minmax(220px, 1fr) minmax(0, 2.4fr) minmax(
        250px,
        1.15fr
      );
    gap: 14px;
  }

  .home-center {
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .home-banner {
    flex: 0 0 24%;
    min-height: 130px;
    background:
      radial-gradient(ellipse at center, var(--surface-2), transparent 75%),
      var(--texture), var(--bg);
  }

  .home-section-title {
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 14px;
  }

  .home-section-title h2 {
    margin: 0;
    color: var(--text);
    font-family: "Noto Serif KR", "Batang", serif;
    font-size: clamp(25px, 2.15vw, 34px);
    font-weight: 700;
    letter-spacing: -0.8px;
    white-space: nowrap;
    text-shadow: 0 2px 3px var(--shadow);
  }

  .home-section-title svg,
  .home-icon {
    flex-shrink: 0;
    color: var(--text);
    filter: drop-shadow(0 2px 2px var(--shadow));
  }

  .home-rules-header,
  .home-room-header,
  .home-notice-header {
    position: relative;
    padding-bottom: 26px;
    background: linear-gradient(
        90deg,
        transparent,
        var(--border-strong),
        var(--text-2),
        var(--border-strong),
        transparent
      )
      center bottom / 100% 1px no-repeat;
  }

  .home-divider {
    position: absolute;
    left: 50%;
    bottom: 0;
    width: 140px;
    height: 32px;
    transform: translate(-50%, 50%);
    pointer-events: none;
  }

  .home-divider .home-divider-line {
    width: 100%;
    height: 100%;
  }

  .home-room-header .home-divider {
    width: 180px;
    height: 40px;
  }

  .home-rules {
    display: flex;
    flex-direction: column;
    padding: 30px 24px 36px;
    overflow-y: auto;
  }

  .home-rule-list {
    display: flex;
    flex-direction: column;
    padding-top: 14px;
  }

  .home-rule-item {
    display: flex;
    align-items: flex-start;
    gap: 16px;
    padding: 26px 4px;
    border-bottom: 1px solid var(--border-soft);
  }

  .home-rule-item p {
    margin: 0;
    color: var(--text);
    font-size: clamp(15px, 1.3vw, 20px);
    font-weight: 500;
    line-height: 1.85;
    letter-spacing: -0.6px;
    word-break: keep-all;
  }

  .home-rule-item .home-icon {
    margin-top: 3px;
  }

  .home-rule-list::after,
  .home-notice-list::after {
    content: "";
    display: block;
    width: 100%;
    height: 26px;
    margin-top: 36px;
    background: var(--text-3);
    mask: var(--ornament) center / 110px 26px no-repeat;
  }

  .home-rooms {
    flex: 1;
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    padding: 12px 24px 26px;
    overflow: hidden;
  }

  .home-room-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-shrink: 0;
    gap: 12px;
    min-height: 72px;
    padding: 0 6px 14px;
  }

  .home-room-list {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 24px 8px 12px 0;
    overflow-y: auto;
    overflow-x: hidden;
    scrollbar-gutter: stable;
    overscroll-behavior: contain;
  }

  .home-create-button {
    position: relative;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    width: clamp(48px, 4.5vw, 68px);
    height: clamp(48px, 4.5vw, 68px);
    padding: 0;
    border: 2px solid var(--border-strong);
    border-radius: 50%;
    color: var(--text);
    background: radial-gradient(
      circle at 35% 20%,
      var(--primary-hover),
      var(--primary),
      var(--primary-soft)
    );
    box-shadow:
      inset 0 0 0 3px var(--bg),
      inset 0 0 0 4px var(--border-strong),
      0 4px 8px var(--shadow);
    transition:
      transform 0.2s ease,
      filter 0.2s ease;
  }

  .home-create-button:not(:disabled):hover {
    filter: brightness(1.1);
    transform: translateY(-2px);
  }

  .home-create-button svg {
    transition: transform 0.25s ease;
  }

  .home-create-button:not(:disabled):hover svg {
    transform: rotate(90deg);
  }

  .home-room-row {
    position: relative;
    flex-shrink: 0;
    min-height: 58px;
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(76px, 0.25fr) minmax(
        88px,
        0.28fr
      );
    align-items: center;
    gap: 12px;
    padding: 7px 18px 7px 12px;
    border: 1px solid var(--border-strong);
    border-radius: 4px;
    background:
      var(--texture),
      linear-gradient(110deg, var(--surface-2), var(--surface), var(--bg));
    box-shadow:
      inset 0 0 0 3px var(--bg),
      0 2px 5px var(--shadow);
    transition:
      filter 0.2s ease,
      transform 0.2s ease;
  }

  .home-room-row:hover {
    filter: brightness(1.1);
    transform: translateY(-1px);
  }

  .home-room-name {
    display: flex;
    align-items: center;
    min-width: 0;
    gap: 14px;
    color: var(--text);
    font-size: clamp(16px, 1.45vw, 22px);
    font-weight: 600;
  }

  .home-room-name span {
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .home-room-name svg {
    flex-shrink: 0;
    width: 44px;
    height: 44px;
    padding: 9px;
    color: var(--text);
    background: var(--surface-2);
    border: 1px solid var(--border-strong);
    border-radius: 50%;
  }

  .home-room-count {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 9px;
    padding-left: 10px;
    border-left: 1px solid var(--border-soft);
    color: var(--text-2);
    font-size: clamp(15px, 1.3vw, 20px);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .home-room-count svg {
    flex-shrink: 0;
    width: 20px;
    height: 20px;
  }

  .home-join-button {
    width: 100%;
  }

  .home-join-button button {
    width: 100%;
    min-height: 38px;
    padding: 7px 10px;
    white-space: nowrap;
  }

  .home-notices {
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    padding: 30px 22px 36px;
    overflow-y: auto;
  }

  .home-notice-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .home-more {
    flex-shrink: 0;
    color: var(--text-2);
    font-size: 13px;
    white-space: nowrap;
  }

  .home-notice-list {
    display: flex;
    flex-direction: column;
    padding-top: 18px;
  }

  .home-notice-item {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-height: clamp(48px, 6.2vh, 68px);
    padding: 12px 0 12px 20px;
    border-bottom: 1px solid var(--border-soft);
    transition: background-color 0.2s ease;
  }

  .home-notice-item::before {
    content: "";
    position: absolute;
    left: 3px;
    top: 50%;
    width: 8px;
    height: 8px;
    border: 1px solid var(--text-2);
    background: var(--accent);
    transform: translateY(-50%) rotate(45deg);
  }

  .home-notice-item:hover {
    background: var(--primary-soft);
  }

  .home-notice-title {
    min-width: 0;
    color: var(--text);
    font-size: clamp(13px, 1.12vw, 18px);
    font-weight: 500;
    line-height: 1.6;
    letter-spacing: -0.6px;
    word-break: keep-all;
  }

  .home-notice-date {
    flex-shrink: 0;
    color: var(--text-2);
    font-size: clamp(12px, 1.05vw, 16px);
    white-space: nowrap;
  }

  .home-room-list,
  .home-rules,
  .home-notices {
    scrollbar-width: thin;
    scrollbar-color: var(--border-strong) var(--bg);
  }

  @media (min-width: 1100px) {
    .home-layout {
      grid-template-rows: minmax(0, 1fr);
    }

    .home-banner {
      min-height: 0;
    }
  }

  @media (max-width: 1400px) {
    .home-rules,
    .home-notices {
      padding: 26px 16px;
    }

    .home-rooms {
      padding: 12px 18px 24px;
    }

    .home-section-title {
      gap: 10px;
    }

    .home-section-title svg {
      width: 30px;
      height: 30px;
    }
  }

  @media (max-width: 1099px) {
    .home-layout {
      grid-template-columns: minmax(200px, 1fr) minmax(0, 3fr);
    }

    .home-notices {
      grid-column: 1 / -1;
    }

    .home-banner {
      flex: none;
      height: 150px;
    }

    .home-rooms {
      min-height: 340px;
    }
  }

  @media (max-width: 700px) {
    padding: 8px;
    gap: 10px;

    .home-layout {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .home-center {
      order: -1;
      gap: 10px;
    }

    .home-banner {
      height: 110px;
      min-height: 110px;
    }

    .home-rooms {
      padding: 12px;
    }

    .home-section-title h2 {
      font-size: 22px;
    }

    .home-rule-item {
      gap: 12px;
    }

    .home-rules,
    .home-notices {
      padding: 22px 18px;
    }

    .home-room-row {
      grid-template-columns: minmax(0, 1fr) 58px 72px;
      gap: 6px;
      padding: 6px;
    }

    .home-room-name {
      gap: 6px;
      font-size: 14px;
    }

    .home-room-name svg {
      width: 30px;
      height: 30px;
      padding: 5px;
    }

    .home-room-count {
      gap: 5px;
      font-size: 13px;
    }

    .home-room-count svg {
      width: 14px;
      height: 14px;
    }

    .home-join-button button {
      padding: 6px;
      font-size: 12px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      animation: none !important;
      transition: none !important;
    }

    .home-room-row:hover,
    .home-create-button:hover svg {
      transform: none;
    }
  }
`;

/* ==============================
   데이터
============================== */

const notices = [
  { id: 1, title: "[안내] 시즌 1 오픈 안내", date: "오늘" },
  { id: 2, title: "[업데이트] 신규 기능 추가 안내", date: "어제" },
  { id: 3, title: "[이벤트] 첫 플레이 보상 이벤트", date: "12.01" },
  { id: 4, title: "[공지] 서버 점검 안내", date: "11.28" },
  { id: 5, title: "[안내] 이용 수칙 및 게임 가이드", date: "11.25" },
  { id: 6, title: "[이벤트] 주말 접속 이벤트", date: "11.22" },
  { id: 7, title: "[업데이트] 편의성 개선 사항", date: "11.20" },
  { id: 8, title: "[안내] 알려진 이슈 및 임시 조치", date: "11.18" },
];

const rules = [
  { id: 1, icon: "chat", text: "질문은 방장만 가능" },
  { id: 2, icon: "users", text: "인원수는 2인, 4인, 6인" },
  {
    id: 3,
    icon: "alert",
    text: (
      <>
        게임 도중 나갈 경우,
        <br />
        10분 안에 접속하지 않으면
        <br />
        게임이 초기화됩니다.
      </>
    ),
  },
];

const icons = {
  book: (
    <>
      <path d="M12 5C9 2 5 2 2 4v16c4-2 7-2 10 1" />
      <path d="M12 5c3-3 7-3 10-1v16c-4-2-7-2-10 1z" />
      <path d="M12 5v16" />
    </>
  ),
  users: (
    <>
      <circle cx="12" cy="7" r="3" />
      <path d="M6 21v-3a6 6 0 0 1 12 0v3z" />
      <circle cx="4" cy="10" r="2" />
      <circle cx="20" cy="10" r="2" />
      <path d="M4 14a4 4 0 0 0-3 4v2h3" />
      <path d="M20 14a4 4 0 0 1 3 4v2h-3" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="7" r="4" />
      <path d="M4 22v-3a8 8 0 0 1 16 0v3z" />
    </>
  ),
  chat: (
    <>
      <path d="M4 3h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H9l-6 4v-4a2 2 0 0 1-1-2V5a2 2 0 0 1 2-2z" />
      <circle cx="7" cy="9" r="0.8" />
      <circle cx="12" cy="9" r="0.8" />
      <circle cx="17" cy="9" r="0.8" />
      <circle cx="7" cy="14" r="0.8" />
      <circle cx="12" cy="14" r="0.8" />
      <circle cx="17" cy="14" r="0.8" />
    </>
  ),
  alert: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v8" />
      <circle cx="12" cy="18" r="0.7" />
    </>
  ),
  megaphone: (
    <>
      <path d="M3 9h6l12-6v18L9 15H3z" />
      <path d="M6 15l2 7h4l-2-7" />
    </>
  ),
  plus: <path d="M12 3v18M3 12h18" />,
};

/* ==============================
   아이콘 컴포넌트
============================== */

export function HomeIcon({ name, size = 30 }) {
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
      className="home-icon"
      aria-hidden="true"
    >
      {icons[name]}
    </svg>
  );
}

function RoomUsersIcon() {
  return (
    <svg
      width="36"
      height="36"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <circle cx="12" cy="6" r="3" />
      <circle cx="4.5" cy="9" r="2.3" />
      <circle cx="19.5" cy="9" r="2.3" />
      <path d="M6 21v-4a6 6 0 0 1 12 0v4z" />
      <path d="M1 21v-4a4 4 0 0 1 5-4v8z" />
      <path d="M23 21v-4a4 4 0 0 0-5-4v8z" />
    </svg>
  );
}

function RoomUserIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <circle cx="12" cy="7" r="5" />
      <path d="M3 23v-3a9 9 0 0 1 18 0v3z" />
    </svg>
  );
}

/* ==============================
   게임방 카드
============================== */

export function HomeRoomRow({ room, onJoin }) {
  const roomId = room.roomId ?? room.id;
  const title = room.title ?? room.name ?? "이름 없는 게임방";
  const participantCount =
    room.participantCount ?? room.currentParticipants ?? room.memberCount ?? 0;
  const maxParticipants = room.maxParticipants ?? room.maxPlayers;
  const isPlaying = room.isPlaying ?? false;

  const isFull = maxParticipants != null && participantCount >= maxParticipants;

  const cannotJoin = isPlaying || isFull || !roomId;

  return (
    <div className="home-room-row">
      <div className="home-room-name">
        <RoomUsersIcon />
        <span title={title}>{title}</span>
      </div>

      <div className="home-room-count">
        <RoomUserIcon />
        <span>
          {maxParticipants != null
            ? `${participantCount} / ${maxParticipants}`
            : participantCount}
        </span>
      </div>

      <div className="home-join-button">
        <Btn onClick={onJoin} disabled={cannotJoin}>
          {cannotJoin ? "입장 불가" : "입장"}
        </Btn>
      </div>
    </div>
  );
}

/* ==============================
   홈 화면
============================== */

function Home() {
  const navigate = useNavigate();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [roomName, setRoomName] = useState("");
  const [rooms, setRooms] = useState([]);

  // 게임방 목록 조회
  const fetchChatRooms = async () => {
    try {
      const response = await getChatList();
      console.log("게임방 목록 응답:", response.data);

      const data = response.data;
      const roomList = Array.isArray(data)
        ? data
        : (data?.rooms ?? data?.content ?? data?.data ?? []);

      setRooms(Array.isArray(roomList) ? roomList : []);
    } catch (error) {
      console.error("게임방 목록 조회 실패:", error);
      console.error("서버 응답:", error.response?.data);
    }
  };

  // 홈 화면 진입 시 목록 조회
  useEffect(() => {
    fetchChatRooms();
  }, []);

  // 게임방 생성
  const handleCreateRoom = async () => {
    if (!roomName.trim()) {
      alert("채팅방 이름을 입력해주세요.");
      return;
    }

    try {
      await createChatRoom({
        name: roomName.trim(),
      });

      setIsModalOpen(false);
      setRoomName("");

      // 생성된 방을 홈 목록에 즉시 반영
      await fetchChatRooms();
    } catch (error) {
      console.error("채팅방 생성 실패:", error);
      console.error("서버 응답:", error.response?.data);
      alert("채팅방 생성에 실패했습니다.");
    }
  };

  return (
    <PageShell>
      <HomeContainer className="home-page">
        <main className="home-layout">
          {/* 왼쪽 게임 룰 */}
          <Panel as="aside" className="home-rules">
            <div className="home-rules-header">
              <div className="home-section-title">
                <SectionTitle icon={icons.book} title="게임 룰" />
              </div>
              <div className="home-divider">
                <Divider />
              </div>
            </div>

            <div className="home-rule-list">
              {rules.map((rule) => (
                <div className="home-rule-item" key={rule.id}>
                  <HomeIcon name={rule.icon} size={34} />
                  <p>{rule.text}</p>
                </div>
              ))}
            </div>
          </Panel>

          {/* 중앙 영역 */}
          <section className="home-center">
            <Panel className="home-banner" />

            {/* 게임방 목록 */}
            <Panel as="section" className="home-rooms">
              <div className="home-room-header">
                <div className="home-section-title">
                  <SectionTitle icon={icons.users} title="게임 방 목록" />
                </div>

                <button
                  type="button"
                  className="home-create-button"
                  aria-label="게임방 만들기"
                  title="게임방 만들기"
                  onClick={() => setIsModalOpen(true)}
                >
                  <HomeIcon name="plus" size={30} />
                </button>

                <div className="home-divider">
                  <Divider />
                </div>
              </div>

              <div className="home-room-list">
                {rooms.length === 0 ? (
                  <p>생성된 게임방이 없습니다.</p>
                ) : (
                  rooms.map((room) => {
                    const roomId = room.roomId ?? room.id;

                    return (
                      <HomeRoomRow
                        key={roomId}
                        room={room}
                        onJoin={() => navigate(`/room/${roomId}`)}
                      />
                    );
                  })
                )}
              </div>
            </Panel>
          </section>

          {/* 오른쪽 공지사항 */}
          <Panel as="aside" className="home-notices">
            <div className="home-notice-header">
              <div className="home-section-title">
                <SectionTitle
                  icon={icons.megaphone}
                  title="공지사항"
                  size={34}
                />
              </div>

              <span className="home-more">더보기 ›</span>

              <div className="home-divider">
                <Divider />
              </div>
            </div>

            <div className="home-notice-list">
              {notices.map((notice) => (
                <div className="home-notice-item" key={notice.id}>
                  <span className="home-notice-title">{notice.title}</span>
                  <span className="home-notice-date">{notice.date}</span>
                </div>
              ))}
            </div>
          </Panel>
        </main>
      </HomeContainer>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="게임방 만들기"
      >
        <input
          type="text"
          placeholder="채팅방 이름을 입력하세요."
          value={roomName}
          onChange={(e) => setRoomName(e.target.value)}
        />

        <button type="button" onClick={handleCreateRoom}>
          생성하기
        </button>
      </Modal>
    </PageShell>
  );
}

export default Home;
