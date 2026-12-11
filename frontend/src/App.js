
import React from "react";
import "./App.css";


import {
  BrowserRouter as Router,
  Routes,
  Route,
  Outlet,
} from "react-router-dom";

import Home from "./pages/Home";

<<<<<<< HEAD
/* 공통 레이아웃 */
=======
/* ───────── 공통 레이아웃 ───────── */
>>>>>>> d1bff9196e92e59f53253470410e898dd757236c

const Layout = () => {
  return (
    <div>
      <Outlet />
    </div>
  );
};

/* ───────── 페이지 ───────── */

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

// 프로필 페이지
const Profile = () => {
  return <div>프로필 페이지</div>;
};

/* ───────── App ───────── */

function App() {
  return (
    <Router>
      <Routes>

        {/* 로그인 및 회원가입 */}
        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="/signup"
          element={<Signup />}
        />

        {/* 공통 레이아웃을 사용하는 페이지 */}
        <Route element={<Layout />}>

          <Route
            path="/"
            element={<Home />}
          />

          <Route
            path="/rooms"
            element={<RoomList />}
          />

          <Route
            path="/room/:roomId"
            element={<ChatRoom />}
          />

          <Route
            path="/profile"
            element={<Profile />}
          />

        </Route>

      </Routes>
    </Router>
  );
}

export default App;
