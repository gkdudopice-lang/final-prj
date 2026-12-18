import axios from "axios";

export const HM_DOMAIN = "";
export const WS_URL = process.env.REACT_APP_WS_URL || "ws://localhost:8111/ws";

const AxiosInstance = axios.create({ baseURL: HM_DOMAIN });

// 자동 재발급 타이머
let reissueTimer = null;

// 같은 탭 안에서 중복 재발급 방지
let reissuePromise = null;

// 여러 탭에서 재발급 중복 방지용 잠금 이름
const REISSUE_LOCK = "auth-reissue-lock";

// 로그아웃 / 인증 정보 정리
export const clearAuth = () => {
  if (reissueTimer) {
    clearTimeout(reissueTimer);
    reissueTimer = null;
  }

  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("accessTokenExpiresAt");
};

// 새 토큰 저장 및 자동 재발급 예약
export const saveAuth = (data) => {
  const hasPreviousToken = !!localStorage.getItem("accessToken");

  const expiresIn = Number(data.accessTokenExpiresIn);

  if (!Number.isFinite(expiresIn) || expiresIn <= 0) {
    console.error("잘못된 accessTokenExpiresIn:", data.accessTokenExpiresIn);
    throw new Error("Access Token 만료 시간이 올바르지 않습니다.");
  }

  localStorage.setItem("accessToken", data.accessToken);
  localStorage.setItem("refreshToken", data.refreshToken);

  // 서버 값이 만료까지 남은 시간(ms)이라고 가정
  const expiresAt = Date.now() + expiresIn;

  localStorage.setItem("accessTokenExpiresAt", String(expiresAt));

  console.log(hasPreviousToken ? "토큰 재발급 성공" : "로그인 토큰 저장");
  console.log("토큰 만료까지:", Math.round(expiresIn / 1000), "초");

  scheduleAutoReissue(expiresAt);
};

// 만료 10초 전에 자동 재발급 예약
export const scheduleAutoReissue = (expiresAt) => {
  if (reissueTimer) {
    clearTimeout(reissueTimer);
    reissueTimer = null;
  }

  if (!expiresAt || !localStorage.getItem("refreshToken")) {
    return;
  }

  const remainingTime = Number(expiresAt) - Date.now();

  if (remainingTime <= 0) {
    console.error("토큰 만료 시간이 이미 지났습니다:", expiresAt);
    return;
  }

  const delay = Math.max(remainingTime - 10000, 1000);

  console.log("다음 재발급까지:", Math.round(delay / 1000), "초");

  reissueTimer = setTimeout(async () => {
    try {
      await reissueWithLock();
    } catch (error) {
      console.error("자동 재발급 실패:", error);

      if ([401, 403].includes(error.response?.status)) {
        clearAuth();
        alert("로그인이 만료되었습니다. 다시 로그인해 주세요.");
        window.location.href = "/login";
      } else {
        reissueTimer = setTimeout(() => {
          reissueWithLock().catch(console.error);
        }, 5000);
      }
    }
  }, delay);
};
// 토큰 재발급 요청
const requestReissue = async (previousAccessToken) => {
  // 다른 탭에서 이미 갱신했다면 새 토큰 사용
  const currentAccessToken = localStorage.getItem("accessToken");

  if (previousAccessToken && currentAccessToken !== previousAccessToken) {
    return {
      accessToken: currentAccessToken,
    };
  }

  const refreshToken = localStorage.getItem("refreshToken");

  if (!refreshToken) {
    throw new Error("Refresh Token이 없습니다.");
  }

  const { data } = await axios.post(`${HM_DOMAIN}/auth/reissue`, {
    refreshToken,
  });

  saveAuth(data);

  return data;
};

// 여러 탭에서 재발급이 겹치지 않도록 잠금
const reissueWithLock = async () => {
  if (reissuePromise) {
    return reissuePromise;
  }

  const previousAccessToken = localStorage.getItem("accessToken");

  const execute = async () => {
    return requestReissue(previousAccessToken);
  };

  if (navigator.locks?.request) {
    reissuePromise = navigator.locks
      .request(REISSUE_LOCK, execute)
      .finally(() => {
        reissuePromise = null;
      });
  } else {
    // Web Locks 미지원 브라우저에서는 현재 탭 내부에서만 중복 방지
    reissuePromise = execute().finally(() => {
      reissuePromise = null;
    });
  }

  return reissuePromise;
};

// 다른 탭에서 토큰이 갱신되면 현재 탭도 타이머 갱신
window.addEventListener("storage", (event) => {
  if (event.key === "accessTokenExpiresAt") {
    if (event.newValue) {
      scheduleAutoReissue(event.newValue);
    } else if (reissueTimer) {
      clearTimeout(reissueTimer);
      reissueTimer = null;
    }
  }
});
// 모든 요청에 JWT 자동 첨부
AxiosInstance.interceptors.request.use((config) => {
  const accessToken = localStorage.getItem("accessToken");

  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }

  return config;
});
// 페이지 새로고침 후에도 자동 재발급 타이머 복구
const savedExpiry = localStorage.getItem("accessTokenExpiresAt");

if (savedExpiry && localStorage.getItem("refreshToken")) {
  scheduleAutoReissue(savedExpiry);
}

// 기존 401 자동 재발급 기능 유지
AxiosInstance.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    const url = original?.url ?? "";

    const isAuthCall =
      url.includes("/auth/login") ||
      url.includes("/auth/kakao") ||
      url.includes("/auth/naver") ||
      url.includes("/auth/google") ||
      url.includes("/auth/reissue");

    if (
      err.response?.status !== 401 ||
      isAuthCall ||
      !original ||
      original._retry
    ) {
      return Promise.reject(err);
    }

    original._retry = true;

    try {
      const data = await reissueWithLock();

      original.headers.Authorization = `Bearer ${data.accessToken}`;

      return AxiosInstance(original);
    } catch (e) {
      clearAuth();
      alert("로그인이 만료되었습니다. 다시 로그인해 주세요.");
      window.location.href = "/login";
      localStorage.removeItem("authority");
      return Promise.reject(e);
    }
  },
);

export default AxiosInstance;
