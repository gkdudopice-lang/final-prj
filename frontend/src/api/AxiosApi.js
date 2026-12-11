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

// 게임방 종료
export const deleteChatRoom = (roomId) => {
  return AxiosInstance.delete(`/chat/room/${roomId}`);
};
