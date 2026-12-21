// 회원가입과 마이페이지에서 동일한 입력 규칙 및 서버 오류를 사용한다.
export function validateProfile({ userId, nickname }) {
  const errors = {};
  const id = userId.trim();
  const nick = nickname.trim();

  if (!id) errors.userId = "아이디를 입력해 주세요.";
  else if (id.length > 50) errors.userId = "아이디는 50자까지 입력할 수 있어요.";

  if (!nick) errors.nickname = "닉네임을 입력해 주세요.";
  else if (nick.length < 2 || nick.length > 10)
    errors.nickname = "닉네임은 2~10자로 입력해 주세요.";

  return errors;
}

export function profileFieldError(error, messages = {}) {
  const { code, message } = error.response?.data ?? {};
  switch (code) {
    case "DUPLICATE_USER_ID":
    case "INVALID_USER_ID":
    case "USER_ID_IMMUTABLE":
      return { userId: messages[code] ?? message };
    case "DUPLICATE_NICKNAME":
    case "INVALID_NICKNAME":
      return { nickname: messages[code] ?? message };
    default:
      return null;
  }
}
