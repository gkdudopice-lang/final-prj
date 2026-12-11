import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import styled from "styled-components";

import AuthPanel from "../components/AuthPanel";
import Field from "../components/Field";
import Btn from "../components/Btn";

/* 공통 Btn은 width가 고정돼 있지 않아서, 감싸는 div로 가로폭을 꽉 채운다 */
const SubmitWrap = styled.div`
  margin-top: 8px;

  button {
    width: 100%;
    padding: 13px 20px;
  }
`;

/* ───────── 입력값 검사 ─────────
   에러가 없으면 빈 객체 {} 를 돌려준다. */
const validate = ({ email, password }) => {
  const errors = {};

  if (!email.trim()) {
    errors.email = "이메일을 입력해 주세요.";
  } else if (!/^\S+@\S+\.\S+$/.test(email)) {
    errors.email = "이메일 형식이 올바르지 않아요.";
  }

  if (!password) {
    errors.password = "비밀번호를 입력해 주세요.";
  }

  return errors;
};

/* ───────── 서버 요청 (임시) ─────────
   TODO: 백엔드에 로그인 API가 생기면 아래를 fetch로 교체하세요.
   const res = await fetch("/api/auth/login", {
     method: "POST",
     headers: { "Content-Type": "application/json" },
     body: JSON.stringify(form),
   });
   if (!res.ok) throw new Error("이메일 또는 비밀번호가 올바르지 않아요.");
*/
const requestLogin = async (form) => {
  await new Promise((resolve) => setTimeout(resolve, 600));
  console.log("로그인 요청", form);
};

function Login() {
  const navigate = useNavigate();

  // 입력값, 에러, 전송 중 여부를 각각 state로 관리
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 입력할 때마다 호출: name에 해당하는 값만 바꾸고, 그 칸의 에러는 지운다
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
    setSubmitError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); // 폼 기본 동작(페이지 새로고침) 막기

    const newErrors = validate(form);
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return; // 에러가 있으면 여기서 중단

    try {
      setIsSubmitting(true);
      await requestLogin(form);
      navigate("/"); // 성공하면 홈으로 이동
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setIsSubmitting(false); // 성공/실패와 상관없이 버튼 다시 활성화
    }
  };

  return (
    <AuthPanel
      title="로그인"
      subtitle="계정으로 입장해서 게임을 시작하세요."
      footer={
        <>
          아직 계정이 없나요?
          <Link to="/signup">회원가입</Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate>
        <Field
          label="이메일"
          name="email"
          type="email"
          value={form.email}
          onChange={handleChange}
          placeholder="example@email.com"
          error={errors.email}
          disabled={isSubmitting}
        />

        <Field
          label="비밀번호"
          name="password"
          type="password"
          value={form.password}
          onChange={handleChange}
          placeholder="비밀번호"
          error={errors.password}
          disabled={isSubmitting}
        />

        {submitError && (
          <p role="alert" style={{ color: "var(--danger)", fontSize: 13 }}>
            {submitError}
          </p>
        )}

        <SubmitWrap>
          <Btn type="submit" disabled={isSubmitting}>
            {isSubmitting ? "로그인 중..." : "로그인"}
          </Btn>
        </SubmitWrap>
      </form>
    </AuthPanel>
  );
}

export default Login;
