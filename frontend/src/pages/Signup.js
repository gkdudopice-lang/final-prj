import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AxiosApi from "../api/AxiosApi";
import AuthLayout from "../components/AuthLayout";
import Field from "../components/Field";

/* 입력을 멈추고 이 시간(ms)이 지나면 중복 확인 요청 */
const CHECK_DELAY = 400;

/* ───────── 칸별 검사 (에러 문구 또는 "") ───────── */
/* 아이디 규칙: 영문·숫자만 (백엔드 AuthService 의 규칙과 같게 유지할 것) */
const USER_ID_PATTERN = /^[A-Za-z0-9]+$/;

const checkUserId = (userId) => {
  const id = userId.trim();
  if (!id) return "아이디를 입력해 주세요.";
  if (!USER_ID_PATTERN.test(id))
    return "아이디는 영문과 숫자만 사용할 수 있어요.";
  return "";
};

const checkNickname = (nickname) => {
  const nick = nickname.trim();
  if (!nick) return "닉네임을 입력해 주세요.";
  if (nick.length < 2 || nick.length > 10)
    return "닉네임은 2~10자로 입력해 주세요.";
  return "";
};

/* 비밀번호 규칙: 8자 이상 + 영문 + 숫자 + 특수문자
   특수문자는 아래 목록에 있는 것만 허용 — 한글·공백·그 밖의 기호는 불가
   (백엔드 AuthService 의 PASSWORD_PATTERN 과 같게 유지할 것) */
// 허용 특수문자: ` ~ ! @ # $ % ^ & * | ' " ; : ₩ \ ?
const SPECIAL_CHARS = /[`~!@#$%^&*|'";:₩\\?]/;
const ALLOWED_CHARS = /^[A-Za-z0-9`~!@#$%^&*|'";:₩\\?]+$/; // 영문·숫자·허용 특수문자만
// 안내 문구용 목록
const SPECIAL_LIST = "` ~ ! @ # $ % ^ & * | ' \" ; : ₩ \\ ?";

const checkPwd = (pwd) => {
  if (!pwd) return "비밀번호를 입력해 주세요.";
  if (/\s/.test(pwd)) return "비밀번호에 공백은 넣을 수 없어요.";
  if (!ALLOWED_CHARS.test(pwd)) {
    // 쓸 수 없는 글자 중 기호(( ) - _ ★ 등)가 있으면 허용 특수문자 목록을 안내
    const badChars = [...pwd].filter((ch) => !ALLOWED_CHARS.test(ch));
    const hasBadSymbol = badChars.some((ch) => !/[\p{L}\p{N}]/u.test(ch));
    if (hasBadSymbol) return `특수문자(${SPECIAL_LIST})만 포함해 주세요.`;

    // 한글 등 영문이 아닌 글자
    return "비밀번호는 영문·숫자·특수문자만 사용할 수 있어요.";
  }

  // 빠진 조건을 한 번에 모두 알려준다
  const missing = [];
  if (!/[A-Za-z]/.test(pwd)) missing.push("영문");
  if (!/\d/.test(pwd)) missing.push("숫자");
  if (!SPECIAL_CHARS.test(pwd)) missing.push(`특수문자(${SPECIAL_LIST})`);

  // 마지막 단어 받침에 맞는 조사 ("영문을" / "숫자를")
  const items = missing.join("·");
  const josa = missing[missing.length - 1] === "영문" ? "을" : "를";

  if (pwd.length < 8 && missing.length > 0)
    return `8자 이상, ${items}${josa} 포함해 주세요.`;
  if (pwd.length < 8) return "비밀번호는 8자 이상이어야 해요.";
  if (missing.length > 0) return `${items}${josa} 포함해 주세요.`;
  return "";
};

const checkPwdConfirm = (pwd, pwdConfirm) => {
  if (!pwdConfirm) return "비밀번호를 한 번 더 입력해 주세요.";
  if (pwd !== pwdConfirm) return "비밀번호가 일치하지 않아요.";
  return "";
};

/* 가입하기를 눌렀을 때 전체 검사: 에러가 없으면 빈 객체 {} */
const validate = ({ userId, nickname, pwd, pwdConfirm }) => {
  const errors = {
    userId: checkUserId(userId),
    nickname: checkNickname(nickname),
    pwd: checkPwd(pwd),
    pwdConfirm: checkPwdConfirm(pwd, pwdConfirm),
  };
  Object.keys(errors).forEach((key) => !errors[key] && delete errors[key]);
  return errors;
};

/* ───────── 아이디·닉네임 실시간 중복 확인 ─────────
   status: idle(확인 전) | checking | ok | taken | fail */
const useDuplicateCheck = (value, request, isValid) => {
  const [status, setStatus] = useState("idle");

  useEffect(() => {
    const target = value.trim();

    if (!target || !isValid(target)) {
      setStatus("idle");
      return;
    }

    setStatus("checking");
    let cancelled = false; // 더 늦게 도착한 예전 응답 무시

    const timer = setTimeout(async () => {
      try {
        const res = await request(target);
        if (!cancelled) setStatus(res.data ? "taken" : "ok");
      } catch {
        if (!cancelled) setStatus("fail");
      }
    }, CHECK_DELAY);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [value, request, isValid]);

  return status;
};

const isValidUserId = (v) => USER_ID_PATTERN.test(v);
const isValidNickname = (v) => v.length >= 2 && v.length <= 10;

/* 중복 확인 상태 → 화면 문구
   ending: "예요"(아이디) / "이에요"(닉네임) — 받침에 맞춘 어미 */
const dupMessage = (status, label, ending) => {
  switch (status) {
    case "checking":
      return { hint: `${label} 확인 중…` };
    case "ok":
      return { hint: `사용 가능한 ${label}${ending}.` };
    case "taken":
      return { error: `이미 사용 중인 ${label}${ending}.` };
    case "fail":
      return { error: "중복 확인에 실패했어요. 잠시 후 다시 시도해 주세요." };
    default:
      return {};
  }
};

function Signup() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    userId: "",
    nickname: "",
    pwd: "",
    pwdConfirm: "",
  });
  // 가입하기를 눌렀을 때 생긴 에러 (입력하면 해당 칸은 지워짐)
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [loading, setLoading] = useState(false);

  const idStatus = useDuplicateCheck(
    form.userId,
    AxiosApi.memberExist,
    isValidUserId,
  );
  const nickStatus = useDuplicateCheck(
    form.nickname,
    AxiosApi.nicknameExist,
    isValidNickname,
  );

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({
      ...prev,
      [name]: "",
      // 비밀번호를 바꾸면 확인 칸 결과도 다시 계산
      ...(name === "pwd" ? { pwdConfirm: "" } : {}),
    }));
    setSubmitError("");
  };

  /* ───────── 칸별로 보여줄 문구 ───────── */
  // 규칙에 안 맞으면 바로 안내, 맞으면 중복 확인 결과를 보여줌
  const idRuleError = form.userId.trim() && checkUserId(form.userId);
  const idMsg = idRuleError
    ? { error: idRuleError }
    : dupMessage(idStatus, "아이디", "예요");

  const nickLengthError = form.nickname.trim() && checkNickname(form.nickname);
  const nickMsg = nickLengthError
    ? { error: nickLengthError }
    : dupMessage(nickStatus, "닉네임", "이에요");

  // 입력을 시작한 뒤부터 비밀번호 규칙을 바로 안내
  const pwdLiveError = form.pwd ? checkPwd(form.pwd) : "";

  // 비밀번호 확인: 입력을 시작하면 일치/불일치를 바로 보여줌
  const pwdConfirmMsg = !form.pwdConfirm
    ? {}
    : form.pwd === form.pwdConfirm
      ? { hint: "비밀번호가 일치해요." }
      : { error: "비밀번호가 일치하지 않아요." };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = validate(form);

    // 중복 확인 결과도 함께 반영
    if (!newErrors.userId && idStatus !== "ok") {
      newErrors.userId =
        idStatus === "taken"
          ? "이미 사용 중인 아이디예요."
          : "아이디 중복 확인이 끝난 뒤 가입해 주세요.";
    }
    if (!newErrors.nickname && nickStatus !== "ok") {
      newErrors.nickname =
        nickStatus === "taken"
          ? "이미 사용 중인 닉네임이에요."
          : "닉네임 중복 확인이 끝난 뒤 가입해 주세요.";
    }

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    try {
      setLoading(true);

      // 비밀번호 확인(pwdConfirm)은 서버로 보내지 않는다
      const res = await AxiosApi.memberSignup({
        userId: form.userId.trim(),
        pwd: form.pwd,
        nickname: form.nickname.trim(),
      });

      // 서버는 실패(중복 등)하면 false 를 돌려준다
      if (res.data !== true) {
        setSubmitError(
          "회원가입에 실패했어요. 아이디·닉네임이 방금 사용되었을 수 있어요.",
        );
        return;
      }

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
        hint={idMsg.hint || "영문과 숫자만 사용할 수 있어요."}
        error={errors.userId || idMsg.error}
        disabled={loading}
      />
      <Field
        label="닉네임"
        name="nickname"
        value={form.nickname}
        onChange={handleChange}
        placeholder="게임에서 사용할 이름"
        hint={nickMsg.hint || "2~10자로 입력해 주세요."}
        error={errors.nickname || nickMsg.error}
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
        error={errors.pwd || pwdLiveError}
        disabled={loading}
      />
      <Field
        label="비밀번호 확인"
        name="pwdConfirm"
        type="password"
        value={form.pwdConfirm}
        onChange={handleChange}
        placeholder="비밀번호를 다시 입력"
        hint={pwdConfirmMsg.hint}
        error={errors.pwdConfirm || pwdConfirmMsg.error}
        disabled={loading}
      />
    </AuthLayout>
  );
}

export default Signup;
