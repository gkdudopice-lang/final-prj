import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

import Layout from "./components/Layout";

import Home from "./pages/Home";
import Chatting from "./chat/Chatting";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import MyPage from "./pages/MyPage";
import Admin from "./pages/Admin";
import Community from "./pages/Community.js";
console.log("Community 값:", Community);
console.log("Community타입:", typeof Community);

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
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/room/:roomId" element={<Chatting />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/profile" element={<MyPage />} />
          <Route path="/rooms" element={<RoomList />} />
          <Route path="/room/:roomId" element={<ChatRoom />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/community" element={<Community />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
