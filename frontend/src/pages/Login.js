import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

import Input from "../components/Input";
import Btn from "../components/Btn";
import {
  Page,
  Card,
  Title,
  Field,
  LabelText,
  ErrorText,
  ButtonWrap,
  FooterText,
  StyledLink,
} from "./AuthStyles";

const Login = () => {
  const navigate = useNavigate();

  // 입력값, 에러 메시지, 요청 중 여부를 각각 상태로 관리
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  // 입력할 때마다 실행: name 속성으로 어떤 칸인지 알아내서 그 칸만 갱신
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  // 서버에 보내기 전 화면에서 먼저 검사
  const validate = () => {
    const newErrors = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email)) {
      newErrors.email = "올바른 이메일 형식이 아닙니다.";
    }
    if (form.password.length < 8) {
      newErrors.password = "비밀번호는 8자 이상이어야 합니다.";
    }
    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); // form 기본 동작(새로고침) 막기

    const newErrors = validate();
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return; // 에러가 있으면 여기서 중단

    setLoading(true);
    try {
      // TODO: 백엔드에 로그인 API가 만들어지면 주소를 맞춰주세요
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error("login failed");

      navigate("/"); // 성공하면 홈으로 이동
    } catch (err) {
      setErrors({ form: "이메일 또는 비밀번호를 확인해주세요." });
    } finally {
      setLoading(false); // 성공이든 실패든 버튼을 다시 활성화
    }
  };

  return (
    <Page>
      <Card onSubmit={handleSubmit} noValidate>
        <Title>로그인</Title>

        <Field>
          <LabelText>이메일</LabelText>
          <Input
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            placeholder="example@email.com"
          />
          {errors.email && <ErrorText role="alert">{errors.email}</ErrorText>}
        </Field>

        <Field>
          <LabelText>비밀번호</LabelText>
          <Input
            type="password"
            name="password"
            value={form.password}
            onChange={handleChange}
            placeholder="8자 이상 입력"
          />
          {errors.password && (
            <ErrorText role="alert">{errors.password}</ErrorText>
          )}
        </Field>

        {errors.form && <ErrorText role="alert">{errors.form}</ErrorText>}

        <ButtonWrap>
          <Btn type="submit" disabled={loading}>
            {loading ? "로그인 중..." : "로그인"}
          </Btn>
        </ButtonWrap>

        <FooterText>
          계정이 없으신가요? <StyledLink to="/signup">회원가입</StyledLink>
        </FooterText>
      </Card>
    </Page>
  );
};

export default Login;
