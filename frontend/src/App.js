import React from "react";
import {
  BrowserRouter as Router,
  Navigate,
  Routes,
  Route,
  useOutletContext,
} from "react-router-dom";

import Layout from "./components/Layout";
import AxiosApi from "./api/AxiosApi";

import Home from "./pages/Home";
import Chatting from "./pages/Chatting";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import SocialCallback from "./pages/SocialCallback";
import MyPage from "./pages/MyPage";
import Admin from "./pages/Admin";
import Community from "./pages/Community";
import Terms from "./pages/Terms";

function ProfileRoute() {
  const { profile, status, saveProfile, reload } = useOutletContext();
  return (
    <MyPage
      key={profile?.id}
      userId={profile?.userId}
      nickname={profile?.nickname}
      status={status}
      onSave={saveProfile}
      onLoadPhoto={AxiosApi.accountPhoto}
      onRetry={reload}
    />
  );
}

/* =========================
   임시 페이지
========================= */
const RoomList = () => {
  return <div>채팅방 목록 페이지</div>;
};

const ChatRoom = () => {
  return <div>채팅방 페이지</div>;
};

/* =========================
   페이지 라우팅
========================= */
function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/signup" element={<Signup />} />

        {/* 소셜 로그인을 마치고 돌아오는 주소 */}
        <Route path="/oauth/kakao" element={<SocialCallback provider="kakao" />} />
        <Route path="/oauth/naver" element={<SocialCallback provider="naver" />} />
        <Route path="/oauth/google" element={<SocialCallback provider="google" />} />

        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/room/:roomId" element={<Chatting />} />

          <Route path="/profile" element={<ProfileRoute />} />

          <Route
            path="/achievements"
            element={<Navigate to="/profile#achievements" replace />}
          />

          <Route path="/rooms" element={<RoomList />} />
          <Route path="/room/:roomId" element={<ChatRoom />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/community" element={<Community />} />
          <Route path="/terms" element={<Terms />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
