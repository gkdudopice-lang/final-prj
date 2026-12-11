
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import HomeRoomRow from "./HomeRoomRow";
import "./Home.css";

/* ==============================
   임시 데이터
============================== */

const STORAGE_KEY = "homeRooms";

const initialRooms = [
  {
    id: 1,
    title: "추리 마스터 모여라!",
    participantCount: 2,
    maxParticipants: 2,
    isPlaying: true,
  },
  {
    id: 2,
    title: "스무고개 챌린지",
    participantCount: 4,
    maxParticipants: 4,
    isPlaying: true,
  },
  {
    id: 3,
    title: "AI와의 추리 대결",
    participantCount: 2,
    maxParticipants: 6,
    isPlaying: false,
  },
  {
    id: 4,
    title: "초보 환영! 같이 추리해요",
    participantCount: 4,
    maxParticipants: 6,
    isPlaying: false,
  },
  {
    id: 5,
    title: "자유 추리방",
    participantCount: 2,
    maxParticipants: 4,
    isPlaying: false,
  },
];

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
  {
    id: 1,
    icon: "chat",
    text: "질문은 방장만 가능",
  },
  {
    id: 2,
    icon: "users",
    text: "인원수는 2인, 4인, 6인",
  },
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

/* ==============================
   게임방 데이터 관리
============================== */

function loadRooms() {
  try {
    const savedRooms = sessionStorage.getItem(STORAGE_KEY);

    if (!savedRooms) {
      return initialRooms;
    }

    const parsedRooms = JSON.parse(savedRooms);

    return Array.isArray(parsedRooms)
      ? parsedRooms
      : initialRooms;
  } catch {
    return initialRooms;
  }
}

function saveRooms(rooms) {
  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(rooms)
    );
  } catch (error) {
    console.warn("게임방 저장 실패:", error);
  }
}

function canJoinRoom(room) {
  const isFull =
    room.maxParticipants != null &&
    room.participantCount >= room.maxParticipants;

  return !room.isPlaying && !isFull;
}

/* ==============================
   공통 SVG 아이콘
============================== */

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

/* ==============================
   공통 패널 제목
============================== */

function SectionTitle({ icon, title, size = 38 }) {
  return (
    <div className="home-section-title">
      <HomeIcon name={icon} size={size} />
      <h2>{title}</h2>
    </div>
  );
}

/* ==============================
   홈 화면
============================== */

function Home() {
  const navigate = useNavigate();
  const [rooms, setRooms] = useState(loadRooms);

  /* 게임방 생성 */
  const handleCreateRoom = () => {
    const newRoom = {
      id: Date.now(),
      title: "새로운 게임방",
      participantCount: 1,
      maxParticipants: null,
      isPlaying: false,
    };

    const updatedRooms = [...rooms, newRoom];

    setRooms(updatedRooms);
    saveRooms(updatedRooms);

    navigate(`/room/${newRoom.id}`, {
      state: {
        room: newRoom,
        isHost: true,
      },
    });
  };

  /* 게임방 입장 */
  const handleJoinRoom = (room) => {
    if (!canJoinRoom(room)) {
      return;
    }

    navigate(`/room/${room.id}`, {
      state: {
        room,
        isHost: false,
      },
    });
  };

  return (
    <div className="home-page">

      {/* 헤더 */}
      <header className="home-header home-panel" />

      <main className="home-layout">

        {/* 왼쪽 게임 룰 */}
        <aside className="home-rules home-panel">

          <SectionTitle
            icon="book"
            title="게임 룰"
          />

          <div className="home-rule-list">
            {rules.map((rule) => (
              <div
                className="home-rule-item"
                key={rule.id}
              >
                <HomeIcon
                  name={rule.icon}
                  size={34}
                />
                <p>{rule.text}</p>
              </div>
            ))}
          </div>

        </aside>

        {/* 중앙 영역 */}
        <section className="home-center">

          {/* 빈 배너 */}
          <div className="home-banner home-panel" />

          {/* 게임방 목록 */}
          <section className="home-rooms home-panel">

            <div className="home-room-header">

              <SectionTitle
                icon="users"
                title="게임 방 목록"
              />

              <button
                type="button"
                className="home-create-button"
                onClick={handleCreateRoom}
                aria-label="게임방 만들기"
                title="게임방 만들기"
              >
                <HomeIcon name="plus" size={30} />
              </button>

            </div>

            <div className="home-room-list">

              {rooms.map((room) => (
                <HomeRoomRow
                  key={room.id}
                  room={room}
                  onJoin={() => handleJoinRoom(room)}
                />
              ))}

              {rooms.length === 0 && (
                <p className="home-empty">
                  생성된 게임방이 없습니다.
                </p>
              )}

            </div>

          </section>

        </section>

        {/* 오른쪽 공지사항 */}
        <aside className="home-notices home-panel">

          <div className="home-notice-header">

            <SectionTitle
              icon="megaphone"
              title="공지사항"
              size={34}
            />

            <span className="home-more">
              더보기 ›
            </span>

          </div>

          <div className="home-notice-list">

            {notices.map((notice) => (
              <div
                className="home-notice-item"
                key={notice.id}
              >
                <span className="home-notice-title">
                  {notice.title}
                </span>

                <span className="home-notice-date">
                  {notice.date}
                </span>
              </div>
            ))}

          </div>

        </aside>

      </main>

      {/* 푸터 */}
      <footer className="home-footer home-panel" />

    </div>
  );
}

export default Home;
