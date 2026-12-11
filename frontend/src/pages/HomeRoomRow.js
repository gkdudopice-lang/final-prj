import React from "react";
import Btn from "../components/Btn";

/* 게임방 아이콘 */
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

/* 참여 인원 아이콘 */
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

/* 채팅방 카드 기본 구조 */
function HomeRoomRow() {
  return (
    <div className="home-room-row">

      {/* 채팅방 제목 영역 */}
      <div className="home-room-name">
        <RoomUsersIcon />
        <span />
      </div>

      {/* 참여 인원 영역 */}
      <div className="home-room-count">
        <RoomUserIcon />
        <span />
      </div>

      {/* 입장 버튼 영역 */}
      <div className="home-join-button">
        <Btn disabled>
          입장
        </Btn>
      </div>

    </div>
  );
}

export default HomeRoomRow;