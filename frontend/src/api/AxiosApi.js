import AxiosInstance from "./AxiosInstance";

// 게임방 목록 조회
export const getChatList = () => {
  return AxiosInstance.get("/chat/list");
};

// 게임방 생성
export const createChatRoom = (data) => {
  return AxiosInstance.post("/chat/new", data);
};

// 게임방 상세 조회
export const getChatRoom = (roomId) => {
  return AxiosInstance.get(`/chat/room/${roomId}`);
};
// 게임방 참가자 목록 조회
export const getChatParticipants = (roomId) => {
  return AxiosInstance.get(`/chat/room/${roomId}/participants`);
};
// 게임방 종료
export const deleteChatRoom = (roomId) => {
  return AxiosInstance.delete(`/chat/room/${roomId}`);
};

// 아이디 중복 확인 (true면 이미 사용 중)
export const existsUserId = (userId) => {
  return AxiosInstance.get(`/auth/exists/id/${userId}`);
};

// 회원가입 { userId, pwd, nickname }
export const signUp = (data) => {
  return AxiosInstance.post("/auth/signup", data);
};

// 로그인 { userId, pwd } → 토큰(TokenDto)
export const login = (data) => {
  return AxiosInstance.post("/auth/login", data);
};

// 로그아웃
export const logout = () => {
  return AxiosInstance.post("/auth/logout");
};

// 토큰 재발급
export const reissueToken = (refreshToken) => {
  return AxiosInstance.post("/auth/reissue", { refreshToken });
};

// 마이페이지 회원 정보 조회
export const getMyPage = () => {
  return AxiosInstance.get("/auth/mypage");
};
