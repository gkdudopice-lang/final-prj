import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

import Layout from "./components/Layout";
import Home from "./pages/Home";
import Chatting from "./chat/Chatting";

function App() {
  return (
    <Router>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/room/:roomId" element={<Chatting />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
