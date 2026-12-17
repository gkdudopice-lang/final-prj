import AxiosInstance from "./AxiosInstance";

const AxiosApi = {
  // ==============================
  // 회원 관련
  // ==============================

  // 아이디 중복 확인 (true면 이미 사용 중)
  memberExist: async (userId) => {
    return await AxiosInstance.get(
      `/auth/exists/id/${encodeURIComponent(userId)}`,
    );
  },

  // 닉네임 중복 확인 (true면 이미 사용 중)
  nicknameExist: async (nickname) => {
    return await AxiosInstance.get(
      `/auth/exists/nickname/${encodeURIComponent(nickname)}`,
    );
  },

  // 회원가입
  memberSignup: async (data) => {
    return await AxiosInstance.post("/auth/signup", data);
  },

  // 로그인
  memberLogin: async (data) => {
    return await AxiosInstance.post("/auth/login", data);
  },

  // 로그아웃
  memberLogout: async () => {
    return await AxiosInstance.post("/auth/logout");
  },

  // 토큰 재발급
  reissueToken: async (refreshToken) => {
    return await AxiosInstance.post("/auth/reissue", {
      refreshToken,
    });
  },

  // 마이페이지 회원 정보 조회
  accountInfo: async () => {
    return await AxiosInstance.get("/auth/mypage");
  },

  accountPhoto: async () => {
    const res = await AxiosInstance.get("/auth/mypage/photo", { responseType: "blob" });
    return res.status === 204 ? null : res.data;
  },

  updateAccountInfo: ({ userId, nickname, photo, removePhoto }) => {
    if (!photo && !removePhoto) {
      return AxiosInstance.put("/auth/mypage", { userId, nickname });
    }
    const form = new FormData();
    form.append("userId", userId);
    form.append("nickname", nickname);
    if (photo) form.append("photo", photo, "profile.png");
    if (removePhoto) form.append("removePhoto", "true");
    return AxiosInstance.put("/auth/mypage", form);
  },

  // ==============================
  // 채팅방 관련
  // ==============================

  // 게임방 목록 조회
  chatList: async () => {
    return await AxiosInstance.get("/chat/list");
  },

  // 게임방 생성
  chatCreate: async (data) => {
    return await AxiosInstance.post("/chat/new", data);
  },

  // 게임방 상세 조회
  chatRoom: async (roomId) => {
    return await AxiosInstance.get(`/chat/room/${roomId}`);
  },

  // 게임방 종료
  chatDelete: async (roomId) => {
    return await AxiosInstance.delete(`/chat/room/${roomId}`);
  },

  // 같은 게임의 일반/AI 채팅방 ID 조회 { gameRoomId, generalRoomId, agentRoomId }
  chatGameRooms: async (roomId) => {
    return await AxiosInstance.get(`/chat/room/${roomId}/game`);
  },

  // 게임방 참가자 목록 조회
  chatParticipants: async (roomId) => {
    return await AxiosInstance.get(`/chat/room/${roomId}/participants`);
  },
};

export default AxiosApi;
