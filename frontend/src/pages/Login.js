import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AxiosApi from "../api/AxiosApi";

import AuthLayout from "../components/AuthLayout";
import Field from "../components/Field";
import SocialLogin from "../components/SocialLogin";
import { saveAuth } from "../api/AxiosInstance";

function Login() {
  const navigate = useNavigate();

  const [form, setForm] = useState({ userId: "", pwd: "" });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [loading, setLoading] = useState(false);

  // 입력할 때마다 해당 칸 값만 바꾸고, 그 칸의 에러는 지운다
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
    setSubmitError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {};
    if (!form.userId.trim()) newErrors.userId = "아이디를 입력해 주세요.";
    if (!form.pwd) newErrors.pwd = "비밀번호를 입력해 주세요.";
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    try {
      setLoading(true);
      const res = await AxiosApi.memberLogin(form);
      // 토큰 저장 및 자동 재발급 예약
      saveAuth(res.data);

      // 회원 정보 조회
      const memberRes = await AxiosApi.accountInfo();

      // 회원 권한 저장
      localStorage.setItem("authority", memberRes.data.authority);

      // Layout에 로그인 상태 변경 알림
      window.dispatchEvent(new Event("authChanged"));
      navigate("/");
    } catch {
      setSubmitError("아이디 또는 비밀번호가 올바르지 않아요.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="로그인"
      subtitle="계정으로 입장해서 게임을 시작하세요."
      onSubmit={handleSubmit}
      error={submitError}
      submitText="로그인"
      loading={loading}
      footer={
        <>
          아직 계정이 없나요?
          <Link to="/terms">회원가입</Link>
          <SocialLogin />
        </>
      }
    >
      <Field
        label="아이디"
        name="userId"
        value={form.userId}
        onChange={handleChange}
        placeholder="아이디"
        error={errors.userId}
        disabled={loading}
      />
      <Field
        label="비밀번호"
        name="pwd"
        type="password"
        value={form.pwd}
        onChange={handleChange}
        placeholder="비밀번호"
        error={errors.pwd}
        disabled={loading}
      />
    </AuthLayout>
  );
}

export default Login;
