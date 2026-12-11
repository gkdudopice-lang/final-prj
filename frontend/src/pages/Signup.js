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

const Signup = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    nickname: "",
    email: "",
    password: "",
    passwordConfirm: "",
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const validate = () => {
    const newErrors = {};
    if (form.nickname.trim().length < 2) {
      newErrors.nickname = "닉네임은 2자 이상이어야 합니다.";
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email)) {
      newErrors.email = "올바른 이메일 형식이 아닙니다.";
    }
    if (form.password.length < 8) {
      newErrors.password = "비밀번호는 8자 이상이어야 합니다.";
    }
    if (form.password !== form.passwordConfirm) {
      newErrors.passwordConfirm = "비밀번호가 일치하지 않습니다.";
    }
    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = validate();
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setLoading(true);
    try {
      // 비밀번호 확인 값은 서버에 보낼 필요가 없으니 빼고 나머지만 묶기
      const { passwordConfirm, ...payload } = form;

      // TODO: 백엔드에 회원가입 API가 만들어지면 주소를 맞춰주세요
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("signup failed");

      navigate("/login"); // 가입 성공 → 로그인 화면으로
    } catch (err) {
      setErrors({
        form: "회원가입에 실패했습니다. 잠시 후 다시 시도해주세요.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Page>
      <Card onSubmit={handleSubmit} noValidate>
        <Title>회원가입</Title>

        <Field>
          <LabelText>닉네임</LabelText>
          <Input
            name="nickname"
            value={form.nickname}
            onChange={handleChange}
            placeholder="2자 이상 입력"
          />
          {errors.nickname && (
            <ErrorText role="alert">{errors.nickname}</ErrorText>
          )}
        </Field>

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

        <Field>
          <LabelText>비밀번호 확인</LabelText>
          <Input
            type="password"
            name="passwordConfirm"
            value={form.passwordConfirm}
            onChange={handleChange}
            placeholder="비밀번호를 한 번 더 입력"
          />
          {errors.passwordConfirm && (
            <ErrorText role="alert">{errors.passwordConfirm}</ErrorText>
          )}
        </Field>

        {errors.form && <ErrorText role="alert">{errors.form}</ErrorText>}

        <ButtonWrap>
          <Btn type="submit" disabled={loading}>
            {loading ? "가입 중..." : "가입하기"}
          </Btn>
        </ButtonWrap>

        <FooterText>
          이미 계정이 있으신가요? <StyledLink to="/login">로그인</StyledLink>
        </FooterText>
      </Card>
    </Page>
  );
};

export default Signup;
