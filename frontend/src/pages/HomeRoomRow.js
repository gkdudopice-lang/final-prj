
import React from "react";
import Btn from "../components/Btn";

/* ==============================
   게임방 아이콘
============================== */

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

/* ==============================
   참여 인원 아이콘
============================== */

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

function HomeRoomRow({ room, onJoin }) {
  const {
    title,
    participantCount,
    maxParticipants,
    isPlaying,
  } = room;

  // 최대 인원 도달 여부
  const isFull =
    maxParticipants != null &&
    participantCount >= maxParticipants;

  // 입장 불가 여부
  const cannotJoin = isPlaying || isFull;

  // 참여 인원 표시
  const participantText =
    maxParticipants != null
      ? `${participantCount} / ${maxParticipants}`
      : String(participantCount);

  return (
    <div className="home-room-row">

      {/* 게임방 제목 */}
      <div className="home-room-name">
        <RoomUsersIcon />
        <span title={title}>{title}</span>
      </div>

      {/* 참여 인원 */}
      <div className="home-room-count">
        <RoomUserIcon />
        <span>{participantText}</span>
      </div>

      {/* 입장 버튼 */}
      <div className="home-join-button">
        <Btn
          onClick={onJoin}
          disabled={cannotJoin}
        >
          {cannotJoin ? "입장 불가" : "입장"}
        </Btn>
      </div>

    </div>
  );
}

export default HomeRoomRow;
