import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AxiosApi from "../api/AxiosApi";
import AuthLayout from "../components/AuthLayout";
import Field from "../components/Field";

/* 입력값 검사: 에러가 없으면 빈 객체 {} */
const validate = ({ userId, nickname, pwd, pwdConfirm }) => {
  const errors = {};
  const nick = nickname.trim();

  if (!userId.trim()) errors.userId = "아이디를 입력해 주세요.";

  if (!nick) errors.nickname = "닉네임을 입력해 주세요.";
  else if (nick.length < 2 || nick.length > 10)
    errors.nickname = "닉네임은 2~10자로 입력해 주세요.";

  if (!pwd) errors.pwd = "비밀번호를 입력해 주세요.";
  else if (pwd.length < 8) errors.pwd = "비밀번호는 8자 이상이어야 해요.";
  else if (!/[A-Za-z]/.test(pwd)) errors.pwd = "영문을 포함해 주세요.";
  else if (!/\d/.test(pwd)) errors.pwd = "숫자를 포함해 주세요.";
  else if (!/[^A-Za-z0-9]/.test(pwd))
    errors.pwd = "특수문자(!@#$% 등)를 포함해 주세요.";
  else if (/\s/.test(pwd)) errors.pwd = "비밀번호에 공백은 넣을 수 없어요.";

  if (!pwdConfirm) errors.pwdConfirm = "비밀번호를 한 번 더 입력해 주세요.";
  else if (pwd !== pwdConfirm)
    errors.pwdConfirm = "비밀번호가 일치하지 않아요.";

  return errors;
};

function Signup() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    userId: "",
    nickname: "",
    pwd: "",
    pwdConfirm: "",
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [loading, setLoading] = useState(false);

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
      setLoading(true);

      // 아이디 중복 확인
      const exists = await AxiosApi.memberExist(form.userId.trim());
      if (exists.data) {
        setErrors({ userId: "이미 사용 중인 아이디예요." });
        return;
      }

      // 비밀번호 확인(pwdConfirm)은 서버로 보내지 않는다
      await AxiosApi.memberSignup({
        userId: form.userId.trim(),
        pwd: form.pwd,
        nickname: form.nickname.trim(),
      });
      alert("회원가입이 완료되었어요. 로그인해 주세요.");
      navigate("/login");
    } catch {
      setSubmitError("회원가입에 실패했어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="회원가입"
      subtitle="몇 가지만 입력하면 바로 시작할 수 있어요."
      onSubmit={handleSubmit}
      error={submitError}
      submitText="가입하기"
      loading={loading}
      footer={
        <>
          이미 계정이 있나요?
          <Link to="/login">로그인</Link>
        </>
      }
    >
      <Field
        label="아이디"
        name="userId"
        value={form.userId}
        onChange={handleChange}
        placeholder="로그인에 사용할 아이디"
        error={errors.userId}
        disabled={loading}
      />
      <Field
        label="닉네임"
        name="nickname"
        value={form.nickname}
        onChange={handleChange}
        placeholder="게임에서 사용할 이름"
        hint="2~10자로 입력해 주세요."
        error={errors.nickname}
        disabled={loading}
      />
      <Field
        label="비밀번호"
        name="pwd"
        type="password"
        value={form.pwd}
        onChange={handleChange}
        placeholder="비밀번호"
        hint="비밀번호는 8자 이상, 영문·숫자·특수문자를 모두 포함해야 합니다."
        error={errors.pwd}
        disabled={loading}
      />
      <Field
        label="비밀번호 확인"
        name="pwdConfirm"
        type="password"
        value={form.pwdConfirm}
        onChange={handleChange}
        placeholder="비밀번호를 다시 입력"
        error={errors.pwdConfirm}
        disabled={loading}
      />
    </AuthLayout>
  );
}

export default Signup;
