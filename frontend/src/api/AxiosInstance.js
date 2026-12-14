import axios from "axios";

export const HM_DOMAIN = "http://localhost:8111";
export const WS_URL = "ws://localhost:8111/ws";

const AxiosInstance = axios.create({
  baseURL: HM_DOMAIN,
});
// 모든 요청에 JWT 자동 첨부
AxiosInstance.interceptors.request.use(
  (config) => {
    const accessToken = localStorage.getItem("accessToken");

    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }

    return config;
  },
  (error) => Promise.reject(error),
);

export default AxiosInstance;
