import React, { useEffect, useState } from "react";
import styled from "styled-components";
import AxiosApi from "../api/AxiosApi";
import { getAccessToken } from "../api/AxiosInstance";

import bookIcon from "../assets/icons/book.svg";
import usersIcon from "../assets/icons/users.svg";
import userIcon from "../assets/icons/user.svg";
import chatIcon from "../assets/icons/chat.svg";
import alertIcon from "../assets/icons/alert.svg";
import megaphoneIcon from "../assets/icons/megaphone.svg";
import plusIcon from "../assets/icons/plus.svg";
import room_usersIcon from "../assets/icons/room-users.svg";
import room_userIcon from "../assets/icons/room-user.svg";

import searchIcon from "../assets/icons/search.svg";
import Input from "../components/Input";
import Modal from "../components/Modal";
import Btn from "../components/Btn";
import PageShell from "../components/pagedesign/PageShell";
import Panel from "../components/pagedesign/Panel";
import SectionTitle from "../components/pagedesign/SectionTitle";
import Divider from "../components/pagedesign/Divider";
import { useNavigate, useOutletContext } from "react-router-dom";

/* ==============================
   디자인
============================== */

const HomeContainer = styled.div`
  width: 100%;
  min-height: 0;
  height: 100%;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 10px;
  color: var(--text);

  .home-layout {
    flex: 1;
    min-width: 1100px;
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

  /* 공통 제목 */

  .home-section-title {
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 14px;
  }

  .home-section-title h2 {
    margin: 0;
    color: var(--text);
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

  .home-icon-image {
    display: block;
    width: 100%;
    height: 100%;
    background-color: currentColor;
    mask-size: contain;
    mask-position: center;
    mask-repeat: no-repeat;
  }

  /* 제목 아래 장식 구분선 */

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

  .home-room-search {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-shrink: 0;
    min-width: 0;
    width: 97%;
    margin-top: 28px;
    padding: 8px 12px;
    border: 1px solid var(--border-strong);
    border-radius: 25px;
    background: var(--surface);
    box-shadow: inset 0 0 0 2px var(--bg);
  }

  .home-room-search:focus-within {
    border-color: var(--text-2);
  }

  .home-room-search input {
    flex: 1;
    width: 100%;
    min-width: 0;
    padding: 8px 0;
    border: none;
    outline: none;
    background: transparent;
    color: var(--text);
    font: inherit;
    box-shadow: none;
  }

  .home-room-search input::placeholder {
    color: var(--text-2);
  }

  .home-room-list {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 14px 8px 12px 0;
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
    border: none;
    background: transparent;
    color: inherit;
    padding: 0;
    font: inherit;
    cursor: pointer;
    outline: none;
  }

  .home-more:hover {
    opacity: 0.7;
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

  .home-notice-type {
    flex-shrink: 0;
    font-size: 12px;
    color: #a58b68;
    font-weight: 600;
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

  /* 태블릿 및 작은 화면 */
  @media (max-width: 1099px) {
    .home-layout {
      grid-template-columns: minmax(220px, 1fr) minmax(0, 2.4fr) minmax(
          250px,
          1.15fr
        );
    }

    .home-rooms {
      min-height: 0;
    }
  }

  .home-section-title h2 {
    font-size: 22px;
  }

  .home-room-header {
    min-width: 0;
    flex-wrap: wrap;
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

const CreateRoomForm = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;

  & > input {
    flex: 1;
    min-width: 0;
    height: 42px;
  }

  & > button {
    flex-shrink: 0;
    height: 42px;
  }
`;

/* ==============================
   데이터
============================== */

const rules = [
  {
    id: 1,
    icon: "chat",
    text: (
      <>
        방장 <br />
        일반 대화방 및 AI채팅 이용 가능
        <br />
        <br />
        참여자 <br /> 일반 대화방 이용 및 방장의 AI대화 내용 확인 가능
      </>
    ),
  },
  { id: 2, icon: "users", text: "최대 6명까지 참여 가능" },
  {
    id: 3,
    icon: "alert",
    text: (
      <>
        방장이 방을 나가면 방이 종료되고 게임도 함께 종료됩니다.
        <br />
        <br />
        재접속, 중간에 참여시 게임 진행 상황은 참여자를 통해 공유받아야 합니다.
      </>
    ),
  },
];

/* 이미지 아이콘 데이터 */
const icons = {
  search: searchIcon,
  book: bookIcon,
  users: usersIcon,
  user: userIcon,
  chat: chatIcon,
  alert: alertIcon,
  megaphone: megaphoneIcon,
  plus: plusIcon,
  "room-users": room_usersIcon,
  "room-user": room_userIcon,
};

/* 외부 SVG 이미지에 현재 테마 색상 적용 */
function IconImage({ name }) {
  const source = icons[name];
  if (!source) return null;

  return (
    <foreignObject width="24" height="24">
      <span
        className="home-icon-image"
        style={{ maskImage: `url("${source}")` }}
      />
    </foreignObject>
  );
}

export function HomeIcon({ name, size = 30, className = "home-icon" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
    >
      <IconImage name={name} />
    </svg>
  );
}

function RoomUsersIcon() {
  return <HomeIcon name="room-users" size={36} className="" />;
}

function RoomUserIcon() {
  return <HomeIcon name="room-user" size={22} className="" />;
}

/* ==============================
   게임방 카드
============================== */

/* 한 게임방 최대 인원 (서버가 maxParticipants 를 보내 주면 그 값을 우선 사용) */
const MAX_PARTICIPANTS = 6;

export function HomeRoomRow({ room, onJoin }) {
  const roomId = room.roomId ?? room.id;
  const title = room.title ?? room.name ?? "이름 없는 게임방";
  const participantCount =
    room.participantCount ?? room.currentParticipants ?? room.memberCount ?? 0;
  const maxParticipants =
    room.maxParticipants ?? room.maxPlayers ?? MAX_PARTICIPANTS;
  const isPlaying = room.isPlaying ?? false;

  // 최대 인원이 차면 입장 버튼 비활성화
  const isFull = participantCount >= maxParticipants;

  const cannotJoin = isPlaying || isFull || !roomId;

  return (
    <div className="home-room-row">
      <div className="home-room-name">
        <RoomUsersIcon />
        <span title={title}>{title}</span>
      </div>

      <div className="home-room-count">
        <RoomUserIcon />
        <span>{`${participantCount} / ${maxParticipants}`}</span>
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
  const [searchQuery, setSearchQuery] = React.useState("");

  const navigate = useNavigate();
  const { status, reload } = useOutletContext();
  const isLoggedIn = status === "ready";

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [roomName, setRoomName] = useState("");
  const [rooms, setRooms] = useState([]);
  const [notices, setNotices] = useState([]);
  const [communityItems, setCommunityItems] = useState([]);

  /* 검색어에 따라 방 목록 필터링 */
  const filteredRooms = rooms.filter((room) => {
    const roomTitle = room.title ?? room.name ?? "";
    return roomTitle.toLowerCase().includes(searchQuery.trim().toLowerCase());
  });

  // 커뮤니티 공지 및 일반 게시글 조회
  useEffect(() => {
    let active = true;

    const fetchCommunityItems = async () => {
      try {
        const [noticeRes, postRes] = await Promise.all([
          AxiosApi.noticeList(),
          AxiosApi.communityList(),
        ]);

        const noticeList = Array.isArray(noticeRes.data) ? noticeRes.data : [];

        const postList = Array.isArray(postRes.data) ? postRes.data : [];

        const items = [
          ...noticeList
            .filter((notice) => notice.pinned)
            .map((notice) => ({
              id: `notice-${notice.id}`,
              title: notice.title,
              type: "공지",
            })),

          ...postList.map((post) => ({
            id: `post-${post.id}`,
            title: post.title,
            type: "커뮤니티",
          })),
        ];

        if (active) {
          setCommunityItems(items.slice(0, 8));
        }
      } catch (error) {
        console.error("커뮤니티 목록 조회 실패:", error);
      }
    };

    fetchCommunityItems();

    return () => {
      active = false;
    };
  }, []);

  // 방 목록도 인증이 필요하다. 로그아웃 후에는 이전 요청의 응답을 무시한다.
  useEffect(() => {
    if (!isLoggedIn) {
      setRooms([]);
      setIsModalOpen(false);
      setRoomName("");
      return;
    }

    let active = true;
    let fetching = false;
    const fetchChatRooms = async () => {
      if (document.hidden || fetching || !getAccessToken()) return;
      fetching = true;
      try {
        const { data } = await AxiosApi.chatList();
        const roomList = Array.isArray(data)
          ? data
          : (data?.rooms ?? data?.content ?? data?.data ?? []);
        // 게임마다 함께 생성된 AI 전용 방은 목록에 따로 표시하지 않는다.
        if (active) {
          setRooms(
            Array.isArray(roomList)
              ? roomList.filter((room) => room.roomType !== "AGENT")
              : [],
          );
        }
      } catch (error) {
        if (active) console.error("게임방 목록 조회 실패:", error);
      } finally {
        fetching = false;
      }
    };
    fetchChatRooms();
    // 채팅방 참가자 목록과 같은 주기로 갱신하고, 탭을 다시 볼 때는 즉시 확인한다.
    const timer = setInterval(fetchChatRooms, 3000);
    document.addEventListener("visibilitychange", fetchChatRooms);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", fetchChatRooms);
    };
  }, [isLoggedIn]);

  const requireLogin = () => {
    if (isLoggedIn && getAccessToken()) return true;

    setIsModalOpen(false);
    if (status === "error") {
      alert("로그인 상태를 확인할 수 없습니다. 잠시 후 다시 시도해 주세요.");
      reload();
    } else {
      alert("로그인이 필요합니다");
    }
    return false;
  };

  const openCreateRoom = () => {
    if (requireLogin()) setIsModalOpen(true);
  };

  // 게임방 생성
  const handleCreateRoom = async () => {
    if (!requireLogin()) return;

    if (!roomName.trim()) {
      alert("채팅방 이름을 입력해주세요.");
      return;
    }

    try {
      const { data } = await AxiosApi.chatCreate({
        name: roomName.trim(),
      });

      // 기존 서버는 방 ID 문자열을, 새 서버는 일반 방과 AI 방을 함께 반환한다.
      const roomId = Array.isArray(data)
        ? data.find((room) => room.roomType === "GENERAL")?.roomId
        : typeof data === "string" && data.trim().replace(/^"|"$/g, "");

      if (!roomId) {
        throw new Error("roomId가 비어 있습니다.");
      }

      setIsModalOpen(false);
      setRoomName("");

      navigate(`/room/${roomId}`);
    } catch (error) {
      console.error("채팅방 생성 또는 이동 실패:", error);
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
                <SectionTitle
                  icon={<IconImage name="book" />}
                  title="게임 룰"
                />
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
            {/* 게임방 목록 */}
            <Panel as="section" className="home-rooms">
              <div className="home-room-header">
                <div className="home-section-title">
                  <SectionTitle
                    icon={<IconImage name="users" />}
                    title="게임 방 목록"
                  />
                </div>

                <button
                  type="button"
                  className="home-create-button"
                  aria-label="게임방 만들기"
                  title="게임방 만들기"
                  disabled={status === "loading"}
                  onClick={openCreateRoom}
                >
                  <HomeIcon name="plus" size={30} />
                </button>

                <div className="home-divider">
                  <Divider />
                </div>
              </div>
              {/* 게임방 제목 검색 */}
              {status === "ready" && (
                <div className="home-room-search" role="search">
                  <HomeIcon name="search" size={24} />
                  <Input
                    type="search"
                    name="roomSearch"
                    aria-label="게임방 제목 검색"
                    placeholder="검색어를 입력하세요"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                  />
                </div>
              )}
              <div className="home-room-list">
                {status === "guest" ? (
                  <p>로그인하면 게임방 목록을 볼 수 있습니다.</p>
                ) : status === "error" ? (
                  <p>로그인 상태를 확인할 수 없습니다.</p>
                ) : status === "loading" ? null : rooms.length === 0 ? (
                  <p>생성된 게임방이 없습니다.</p>
                ) : (
                  filteredRooms.map((room) => {
                    const roomId = room.roomId ?? room.id;

                    /* 추후 AI 실시간 채팅방 목록 연동 */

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
                  icon={<IconImage name="megaphone" />}
                  title="커뮤니티"
                  size={34}
                />
              </div>

              <button
                type="button"
                className="home-more"
                onClick={() => navigate("/community")}
              >
                더보기 ›
              </button>

              <div className="home-divider">
                <Divider />
              </div>
            </div>

            <div className="home-notice-list">
              {communityItems.length === 0 ? (
                <p>등록된 글이 없습니다.</p>
              ) : (
                communityItems.map((item) => (
                  <div className="home-notice-item" key={item.id}>
                    <span className="home-notice-type">{item.type}</span>
                    <span className="home-notice-title">{item.title}</span>
                  </div>
                ))
              )}
            </div>
          </Panel>
        </main>
      </HomeContainer>

      <Modal
        isOpen={isLoggedIn && isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="게임방 만들기"
      >
        <CreateRoomForm>
          <Input
            type="text"
            placeholder="채팅방 이름을 입력하세요."
            value={roomName}
            onChange={(e) => setRoomName(e.target.value)}
          />

          <Btn type="button" onClick={handleCreateRoom}>
            생성하기
          </Btn>
        </CreateRoomForm>
      </Modal>
    </PageShell>
  );
}

export default Home;
