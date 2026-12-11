import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
} from "react-router-dom";

import Layout from "./components/Layout";
import Home from "./pages/Home";
import MyPage from "./pages/MyPage";

/* ==============================
   임시 페이지
   ============================== */

// 로그인 페이지
const Login = () => {
  return <div>로그인 페이지</div>;
};

// 회원가입 페이지
const Signup = () => {
  return <div>회원가입 페이지</div>;
};

// 채팅방 목록 페이지
const RoomList = () => {
  return <div>채팅방 목록 페이지</div>;
};

// 채팅방 페이지
const ChatRoom = () => {
  return <div>채팅방 페이지</div>;
};

/* ==============================
   페이지 라우팅
   ============================== */

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route path="/signup" element={<Signup />} />

        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />

          <Route path="/rooms" element={<RoomList />} />

          <Route
            path="/room/:roomId"
            element={<ChatRoom />}
          />

          <Route
            path="/profile"
            element={<MyPage />}
          />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;