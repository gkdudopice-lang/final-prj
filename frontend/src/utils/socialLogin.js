import kakaoIcon from "../img/kakao_icon.png";
import naverIcon from "../img/naver_icon.png";
import googleIcon from "../img/google_icon.png";

// 소셜마다 다른 값만 모아 둔 곳 (client_id 는 브라우저에 보여도 되는 값)
export const SOCIALS = {
  kakao: {
    name: "카카오",
    icon: kakaoIcon,
    authUrl: "https://kauth.kakao.com/oauth/authorize",
    clientId: process.env.REACT_APP_KAKAO_CLIENT_ID,
    redirectUri: process.env.REACT_APP_KAKAO_REDIRECT_URI,
    params: { prompt: "login" },
  },
  naver: {
    name: "네이버",
    icon: naverIcon,
    authUrl: "https://nid.naver.com/oauth2.0/authorize",
    clientId: process.env.REACT_APP_NAVER_CLIENT_ID,
    redirectUri: process.env.REACT_APP_NAVER_REDIRECT_URI,
    params: { auth_type: "reauthenticate" },
  },
  google: {
    name: "구글",
    icon: googleIcon,
    authUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    clientId: process.env.REACT_APP_GOOGLE_CLIENT_ID,
    redirectUri: process.env.REACT_APP_GOOGLE_REDIRECT_URI,
    params: { scope: "openid email profile", prompt: "select_account" },
  },
};

const stateKey = (provider) => `${provider}_oauth_state`;

// 소셜 로그인 화면 주소 만들기 + 돌아왔을 때 비교할 state 저장
export const createLoginUrl = (provider) => {
  const { authUrl, clientId, redirectUri, params } = SOCIALS[provider];
  const state = Array.from(
    window.crypto.getRandomValues(new Uint32Array(4)),
    (number) => number.toString(16),
  ).join("-");
  sessionStorage.setItem(stateKey(provider), state);

  const query = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: redirectUri, // 백엔드의 REDIRECT_URI 와 같아야 함
    state,
    ...params,
  });
  return `${authUrl}?${query}`;
};

// 내가 보낸 state 가 맞는지 확인 (한 번 쓰면 지움)
export const checkState = (provider, state) => {
  const saved = sessionStorage.getItem(stateKey(provider));
  sessionStorage.removeItem(stateKey(provider));
  return Boolean(state) && state === saved;
};
