import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import styled from "styled-components";

import AuthPanel from "../components/AuthPanel";
import Field from "../components/Field";
import Btn from "../components/Btn";
import BackBtn from "../components/BackBtn";

const TopRow = styled.div`
  position: absolute;
  top: 14px;
  left: 14px;
  z-index: 1;
`;

const SubmitWrap = styled.div`
  margin-top: 8px;

  button {
    width: 100%;
    padding: 13px 20px;
  }
`;

/* ───────── 입력값 검사 ───────── */
const validate = ({ email, nickname, password, passwordConfirm }) => {
  const errors = {};

  if (!email.trim()) {
    errors.email = "이메일을 입력해 주세요.";
  } else if (!/^\S+@\S+\.\S+$/.test(email)) {
    errors.email = "이메일 형식이 올바르지 않아요.";
  }

  if (!nickname.trim()) {
    errors.nickname = "닉네임을 입력해 주세요.";
  } else if (nickname.trim().length < 2 || nickname.trim().length > 10) {
    errors.nickname = "닉네임은 2~10자로 입력해 주세요.";
  }

  if (!password) {
    errors.password = "비밀번호를 입력해 주세요.";
  } else if (password.length < 8) {
    errors.password = "비밀번호는 8자 이상이어야 해요.";
  } else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    errors.password = "영문과 숫자를 모두 포함해 주세요.";
  }

  if (!passwordConfirm) {
    errors.passwordConfirm = "비밀번호를 한 번 더 입력해 주세요.";
  } else if (password !== passwordConfirm) {
    errors.passwordConfirm = "비밀번호가 일치하지 않아요.";
  }

  return errors;
};

/* ───────── 서버 요청 (임시) ─────────
   TODO: 백엔드에 회원가입 API가 생기면 fetch로 교체하세요.
   비밀번호 확인(passwordConfirm)은 서버로 보낼 필요가 없어서 제외합니다. */
const requestSignup = async ({ email, nickname, password }) => {
  await new Promise((resolve) => setTimeout(resolve, 600));
  console.log("회원가입 요청", { email, nickname, password });
};

function Signup() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    nickname: "",
    password: "",
    passwordConfirm: "",
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
    setSubmitError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = validate(form);
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    try {
      setIsSubmitting(true);
      await requestSignup(form);
      alert("회원가입이 완료되었어요. 로그인해 주세요.");
      navigate("/login");
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthPanel
      title="회원가입"
      subtitle="몇 가지만 입력하면 바로 시작할 수 있어요."
      footer={
        <>
          이미 계정이 있나요?
          <Link to="/login">로그인</Link>
        </>
      }
    >
      {/* 공통 BackBtn: 아무것도 안 넘기면 '이전 페이지'로 이동 */}
      <TopRow>
        <BackBtn to="/login" />
      </TopRow>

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
          label="닉네임"
          name="nickname"
          value={form.nickname}
          onChange={handleChange}
          placeholder="게임에서 사용할 이름"
          hint="2~10자로 입력해 주세요."
          error={errors.nickname}
          disabled={isSubmitting}
        />

        <Field
          label="비밀번호"
          name="password"
          type="password"
          value={form.password}
          onChange={handleChange}
          placeholder="비밀번호"
          hint="8자 이상, 영문과 숫자를 함께 사용해 주세요."
          error={errors.password}
          disabled={isSubmitting}
        />

        <Field
          label="비밀번호 확인"
          name="passwordConfirm"
          type="password"
          value={form.passwordConfirm}
          onChange={handleChange}
          placeholder="비밀번호를 다시 입력"
          error={errors.passwordConfirm}
          disabled={isSubmitting}
        />

        {submitError && (
          <p role="alert" style={{ color: "var(--danger)", fontSize: 13 }}>
            {submitError}
          </p>
        )}

        <SubmitWrap>
          <Btn type="submit" disabled={isSubmitting}>
            {isSubmitting ? "가입 중..." : "가입하기"}
          </Btn>
        </SubmitWrap>
      </form>
    </AuthPanel>
  );
}

export default Signup;
