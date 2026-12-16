import React from "react";
import styled from "styled-components";

import Achievements from "./Achievements";
import { profileFieldError, validateProfile } from "../utils/profile";
import Avatar from "../components/Avatar";
import { preparePhoto } from "../utils/profilePhoto";
import Btn from "../components/Btn";
import Input from "../components/Input";
import PageShell from "../components/pagedesign/PageShell";
import Panel from "../components/pagedesign/Panel";
import Divider from "../components/pagedesign/Divider";
import SectionTitle from "../components/pagedesign/SectionTitle";

import userIcon from "../assets/icons/user.svg";
import defaultAvatarIcon from "../assets/icons/default-avatar.svg";
import pencilIcon from "../assets/icons/pencil.svg";
import profileIdIcon from "../assets/icons/profile-id.svg";
import profileNicknameIcon from "../assets/icons/profile-nickname.svg";

/* ========================================
   마이페이지 스타일
======================================== */

const MyPageContainer = styled(PageShell)`
  /* 반응형 크기 변수 */
  --page-padding: 10px;
  --page-gap: 14px;
  --avatar-size: 244px;
  --panel-padding: 40px;

  width: 100%;
  min-width: 0;
  min-height: 100%;
  display: flex;
  flex-direction: column;
  gap: var(--page-gap);
  padding: var(--page-padding);
  box-sizing: border-box;
  color: var(--text);
  .mypage-main {
    flex: 1 0 auto;
    display: flex;
    flex-direction: column;
    width: 100%;
    max-width: 1180px;
    margin-inline: auto;
    min-width: 0;
    padding: clamp(16px, 2.8vh, 30px) clamp(16px, 2.8vw, 40px);
  }
  /* 페이지 제목 */
  .mypage-title-area {
    flex-shrink: 0;
  }
  .mypage-title-area .mypage-divider {
    margin-top: 10px;
  }
  .mypage-divider {
    background: linear-gradient(
        90deg,
        transparent,
        var(--border-strong),
        var(--text-2),
        var(--border-strong),
        transparent
      )
      center / 100% 1px no-repeat;
  }
  .mypage-content {
    min-width: 0;
    padding: clamp(24px, 4vh, 48px) 0;
  }
  .mypage-panel > :first-child {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }

  .mypage-panel {
    min-width: 0;
    min-height: 340px;
    display: grid;
    grid-template-columns:
      minmax(0, 1fr)
      minmax(0, 1.5fr);
    align-items: center;
    padding: var(--panel-padding);
  }
  /* ========================================
     프로필 이미지 영역
  ======================================== */
  .mypage-avatar-area {
    display: flex;
    flex-direction: column;
    gap: 10px;
    align-items: center;
    justify-content: center;
    min-width: 0;
    padding: 20px;
  }
  .mypage-avatar-frame {
    position: relative;
    width: var(--avatar-size);
    max-width: 100%;
    aspect-ratio: 1 / 1;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 10px;
    border: 2px solid var(--text-2);
    border-radius: 50%;
    background:
      var(--texture),
      radial-gradient(circle at center, var(--surface-2), var(--bg));
    box-shadow:
      inset 0 0 0 3px var(--bg),
      inset 0 0 0 4px var(--border-strong),
      0 6px 18px var(--shadow);
  }
  .mypage-avatar-image {
    position: relative;
    width: 100%;
    height: 100%;
    min-width: 0;
    overflow: hidden;
    border: 1px solid var(--border-strong);
    border-radius: 50%;
    background: radial-gradient(
      circle at 40% 25%,
      var(--surface-2),
      var(--surface),
      var(--bg)
    );
  }
  /* 공통 Avatar 스타일 */
  .mypage-avatar-image > div:first-child {
    width: 100%;
    height: 100%;
    border: none;
    border-radius: 50%;
    background: transparent;
  }
  .mypage-avatar-image img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  /* 외부 SVG 이미지에 테마 색상 적용 */
  .mypage-icon {
    display: block;
    flex-shrink: 0;
    background-color: currentColor;
    mask-position: center;
    mask-repeat: no-repeat;
    mask-size: contain;
  }

  /* 기본 사용자 실루엣 */
  .mypage-default-avatar {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--text-2);
    background: radial-gradient(
      circle at 40% 25%,
      var(--surface-2),
      var(--surface),
      var(--bg)
    );
    pointer-events: none;
  }
  .mypage-default-avatar .mypage-icon {
    width: 72%;
    height: 72%;
    filter: drop-shadow(0 3px 4px var(--shadow));
  }
  .mypage-photo-picker {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: flex-end;
    cursor: pointer;
    border-radius: 50%;
    overflow: hidden;
  }
  .mypage-photo-picker input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: inherit;
  }
  .mypage-photo-picker span {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    width: 100%;
    padding: 10px 0 12%;
    font-size: 15px;
    font-weight: 600;
    color: #eee4cd;
    background: rgba(25, 29, 21, 0.83);
  }
  .mypage-photo-picker .mypage-icon {
    width: 15px;
    height: 15px;
    padding: 0;
    background: currentColor;
  }
  .mypage-photo-picker input:focus-visible + span,
  .mypage-photo-picker:hover > span {
    background: #515b3d;
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  .mypage-photo-note, .mypage-photo-reset {
    font-size: 13px;
    line-height: 1.5;
    color: var(--text-2);
  }
  .mypage-photo-reset {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    cursor: pointer;
  }
  .mypage-photo-reset input {
    accent-color: var(--primary);
  }
  .mypage-avatar-area .mypage-error {
    text-align: center;
  }
  .mypage-field input:focus {
    outline: 2px solid var(--text-2);
    outline-offset: 1px;
  }
  .mypage-input-frame[data-error="true"] {
    background: var(--danger);
  }
  .mypage-error, .mypage-status {
    font-size: 14px;
    line-height: 1.6;
    word-break: keep-all;
  }
  .mypage-error {
    color: var(--danger);
  }
  .mypage-status {
    color: var(--text-2);
    margin-right: auto;
  }
  .mypage-actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: 10px;
  }
  .mypage-actions button, .mypage-actions a {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    padding: 9px 18px;
    min-height: 42px;
    border: 1px solid var(--border-strong);
    border-radius: 4px;
    box-shadow: inset 0 0 0 2px var(--surface);
    font-size: 15px;
    font-weight: 600;
    background-color: var(--primary);
    color: var(--text);
  }
  .mypage-actions button:not(:disabled):hover, .mypage-actions a:hover {
    background-color: var(--primary-hover);
  }
  .mypage-actions[data-editing="true"] button[type="button"] {
    background-color: var(--surface);
  }
  .mypage-actions .mypage-icon {
    width: 16px;
    height: 16px;
  }
  /* ========================================
     사용자 정보 영역
  ======================================== */
  .mypage-info {
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-width: 0;
    gap: 24px;
    padding: 20px clamp(20px, 2.8vw, 40px);
    border-left: 1px solid var(--border-strong);
  }
  /* 중앙 세로 구분선 */
  .mypage-info::before {
    content: "";
    position: absolute;
    left: -1px;
    top: 0;
    bottom: 0;
    width: 1px;
    background: linear-gradient(
      180deg,
      transparent,
      var(--border-strong),
      var(--text-2),
      var(--border-strong),
      transparent
    );
    pointer-events: none;
  }
  .mypage-info::after {
    content: "";
    position: absolute;
    left: -1px;
    top: 50%;
    width: 12px;
    height: 12px;
    transform: translate(-50%, -50%) rotate(45deg);
    border: 1px solid var(--text-2);
    background: var(--surface);
    box-shadow:
      inset 0 0 0 2px var(--bg),
      0 0 6px var(--shadow);
    pointer-events: none;
  }
  /* 아이디 및 닉네임 */
  .mypage-field {
    display: flex;
    flex-direction: column;
    width: 100%;
    min-width: 0;
    gap: 13px;
  }
  .mypage-field-title {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 0;
    color: var(--text);
    font-size: clamp(18px, 1.5vw, 23px);
    font-weight: 700;
    letter-spacing: 0.3px;
    text-shadow: 0 2px 3px var(--shadow);
  }
  .mypage-field-title .mypage-icon {
    flex-shrink: 0;
    width: 25px;
    height: 25px;
    color: var(--text-2);
    filter: drop-shadow(0 2px 2px var(--shadow));
  }
  /* ========================================
     앤티크 입력창
  ======================================== */
  .mypage-input-frame {
    position: relative;
    display: block;
    min-width: 0;
    width: 100%;
    padding: 1px;
    background: var(--border-strong);
    clip-path: polygon(
      10px 0,
      calc(100% - 10px) 0,
      100% 10px,
      100% calc(100% - 10px),
      calc(100% - 10px) 100%,
      10px 100%,
      0 calc(100% - 10px),
      0 10px
    );
  }
  .mypage-input-inner {
    position: relative;
    display: block;
    width: 100%;
    min-width: 0;
    padding: 5px;
    background:
      var(--texture), linear-gradient(180deg, var(--surface), var(--bg));
    clip-path: polygon(
      9px 0,
      calc(100% - 9px) 0,
      100% 9px,
      100% calc(100% - 9px),
      calc(100% - 9px) 100%,
      9px 100%,
      0 calc(100% - 9px),
      0 9px
    );
  }
  .mypage-input-inner::before {
    content: "";
    position: absolute;
    inset: 3px;
    border: 1px solid var(--border);
    clip-path: polygon(
      7px 0,
      calc(100% - 7px) 0,
      100% 7px,
      100% calc(100% - 7px),
      calc(100% - 7px) 100%,
      7px 100%,
      0 calc(100% - 7px),
      0 7px
    );
    pointer-events: none;
  }
  /* 공통 Input 스타일 */
  .mypage-field input {
    display: block;
    width: 100%;
    min-width: 0;
    min-height: 52px;
    padding: 12px 17px;
    border: none;
    border-radius: 0;
    outline: none;
    background: transparent;
    color: var(--text);
    font-size: clamp(15px, 1.2vw, 18px);
    font-weight: 500;
    letter-spacing: 0.5px;
    box-shadow: none;
    text-overflow: ellipsis;
  }
  .mypage-field input::placeholder {
    color: var(--text-3);
    opacity: 1;
  }
  .mypage-field input:disabled {
    opacity: 1;
    color: var(--text);
    background: transparent;
    -webkit-text-fill-color: var(--text);
    cursor: default;
  }
  .mypage-field input:disabled::placeholder {
    color: var(--text-3);
    -webkit-text-fill-color: var(--text-3);
    opacity: 1;
  }
  /* ========================================
     STEP 06. 반응형 레이아웃
  ======================================== */
  /* 대형 데스크톱 */
  @media (min-width: 1600px) {
    --avatar-size: 260px;
    --panel-padding: 48px;
    .mypage-main {
      max-width: 1280px;
    }
    .mypage-panel {
      min-height: 380px;
    }
  }
  /* 일반 노트북 */
  @media (max-width: 1250px) {
    --avatar-size: 210px;
    --panel-padding: 32px;
    .mypage-avatar-area {
      padding: 16px;
    }
  }
  /* 작은 노트북 및 가로형 태블릿 */
  @media (max-width: 1099px) {
    --avatar-size: 190px;
    --panel-padding: 28px;
    .mypage-info {
      gap: 28px;
      padding: 20px 24px;
    }
  }
  /* 높이가 낮은 데스크톱 및 노트북 */
  @media (min-width: 901px) and (max-height: 800px) {
    .mypage-main {
      padding-top: 16px;
      padding-bottom: 16px;
    }

    .mypage-content {
      padding: 26px 0;
    }
    .mypage-panel {
      min-height: 310px;
      padding-top: 26px;
      padding-bottom: 26px;
    }
    .mypage-avatar-area {
      padding-top: 8px;
      padding-bottom: 8px;
    }
    .mypage-info {
      gap: 24px;
      padding-top: 12px;
      padding-bottom: 12px;
    }
    .mypage-field {
      gap: 10px;
    }
  }
  /* 세로형 태블릿 */
  @media (max-width: 900px) {
    --avatar-size: 210px;
    --panel-padding: 30px;
    .mypage-main {
      max-width: 670px;
    }
    .mypage-panel {
      min-height: 0;
      grid-template-columns: minmax(0, 1fr);
    }
    .mypage-avatar-area {
      padding: 16px 0 32px;
    }
    .mypage-info {
      gap: 28px;
      padding: 30px 12px 12px;
      border-left: none;
      border-top: 1px solid var(--border-strong);
    }
    /* 세로 구분선을 가로 구분선으로 변경 */
    .mypage-info::before {
      top: -1px;
      bottom: auto;
      left: 0;
      width: 100%;
      height: 1px;
      background: linear-gradient(
        90deg,
        transparent,
        var(--border-strong),
        var(--text-2),
        var(--border-strong),
        transparent
      );
    }
    .mypage-info::after {
      top: -1px;
      left: 50%;
    }
  }
  /* 모바일 */
  @media (max-width: 700px) {
    --page-padding: 8px;
    --page-gap: 10px;

    --avatar-size: 200px;
    --panel-padding: 20px;
    .mypage-main {
      padding: 20px 6px;
    }
    .mypage-title-area h2 {
      font-size: 22px;
    }
    .mypage-title-area svg {
      width: 30px;
      height: 30px;
    }
    .mypage-content {
      padding: 24px 0;
    }
    .mypage-panel .corner {
      width: 36px;
      height: 36px;
    }
    .mypage-avatar-area {
      padding: 20px 0 30px;
    }
    .mypage-info {
      gap: 24px;
      padding: 28px 0 12px;
    }
    .mypage-field {
      gap: 10px;
    }
    .mypage-field-title {
      font-size: 18px;
    }
    .mypage-field-title .mypage-icon {
      width: 22px;
      height: 22px;
    }
    .mypage-field input {
      min-height: 46px;
      padding: 10px 14px;
      font-size: 15px;
    }
  }
  /* 작은 모바일 */
  @media (max-width: 360px) {
    --avatar-size: 170px;
    --panel-padding: 16px;
    .mypage-main {
      padding-block: 16px;
    }
    .mypage-avatar-frame {
      padding: 8px;
    }
    .mypage-info {
      gap: 20px;
    }
    .mypage-field input {
      padding: 10px 12px;
    }
  }
  /* 애니메이션 최소화 설정 */
  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      animation: none !important;
      transition: none !important;
    }
  }
`;

/* 이미지 아이콘 데이터 */
const icons = {
  "user": userIcon,
  "default-avatar": defaultAvatarIcon,
  "pencil": pencilIcon,
  "profile-id": profileIdIcon,
  "profile-nickname": profileNicknameIcon,
};

/* 외부 이미지 아이콘 */
function MyPageIcon({ name, style }) {
  const source = icons[name];
  if (!source) return null;

  return (
    <span
      className="mypage-icon"
      aria-hidden="true"
      style={{ ...style, maskImage: `url("${source}")` }}
    />
  );
}

/* ========================================
   사용자 정보 표시 영역
======================================== */

function ProfileField({ title, name, value, icon, error, onChange, disabled, inputRef }) {
  return (
    <label className="mypage-field">
      <span className="mypage-field-title">
        <MyPageIcon name={icon} />
        {title}
      </span>
      <span className="mypage-input-frame" data-error={!!error}>
        <span className="mypage-input-inner">
          <Input
            ref={inputRef}
            name={name}
            value={value}
            placeholder={title}
            disabled={disabled}
            onChange={onChange}
            aria-label={title}
            aria-invalid={!!error}
            aria-describedby={error ? `profile-${name}-error` : undefined}
          />
        </span>
      </span>
      {error && (
        <span className="mypage-error" role="alert" id={`profile-${name}-error`}>
          {error}
        </span>
      )}
    </label>
  );
}

function ProfileAvatar({
  nickname, photo, editing, busy, onPick, canReset, reset, onReset, error,
}) {
  const [url, setUrl] = React.useState("");

  React.useEffect(() => {
    if (!photo || typeof photo === "string") return;
    const src = URL.createObjectURL(photo);
    setUrl(src);
    return () => URL.revokeObjectURL(src);
  }, [photo]);

  return (
    <div className="mypage-avatar-area">
      <div className="mypage-avatar-frame">
        <div className="mypage-avatar-image">
          <Avatar
            src={photo instanceof Blob ? url : photo}
            name={nickname || "사용자"}
            size={220}
          />
          {!photo && (
            <div className="mypage-default-avatar">
              <MyPageIcon name="default-avatar" />
            </div>
          )}
          {editing && (
            <label className="mypage-photo-picker">
              <input
                type="file"
                aria-label="프로필 사진 변경"
                accept="image/jpeg,image/png,image/webp"
                disabled={busy}
                onChange={onPick}
              />
              <span>
                <MyPageIcon name="pencil" />
                사진 변경
              </span>
            </label>
          )}
        </div>
      </div>
      {editing && (
        <span className="mypage-photo-note">JPG · PNG · WebP / 최대 10MB</span>
      )}
      {editing && canReset && (
        <label className="mypage-photo-reset">
          <input type="checkbox" checked={reset} onChange={onReset} disabled={busy} />
          기본 이미지 사용
        </label>
      )}
      {error && <span className="mypage-error" role="alert">{error}</span>}
    </div>
  );
}

const profileUpdateMessages = {
  DUPLICATE_USER_ID: "아이디 중복으로 인해 수정할 수 없습니다.",
  DUPLICATE_NICKNAME: "닉네임 중복으로 인해 수정할 수 없습니다.",
};

function ProfileForm({ userId, nickname, status, onSave, onRetry, profileImage, onLoadPhoto }) {
  const [draft, setDraft] = React.useState(null);
  const [errors, setErrors] = React.useState({});
  const [saving, setSaving] = React.useState(false);
  const [notice, setNotice] = React.useState("");
  const [savedPhoto, setSavedPhoto] = React.useState();
  const [preparing, setPreparing] = React.useState(false);
  const [photoError, setPhotoError] = React.useState("");
  const busy = saving || preparing;
  const firstInput = React.useRef(null);
  const editing = draft !== null;
  const originalPhoto = savedPhoto === undefined ? profileImage : savedPhoto;
  const photo = draft?.removePhoto ? null : draft?.photo || originalPhoto;
  const changed = editing && (
    draft.userId.trim() !== userId || draft.nickname.trim() !== nickname ||
    !!draft.photo || !!draft.removePhoto
  );

  React.useEffect(() => {
    if (status !== "ready" || !onLoadPhoto || savedPhoto !== undefined) return;
    let active = true;
    onLoadPhoto()
      .then((image) => {
        if (active) setSavedPhoto(image);
      })
      .catch(() => {
        if (active) setPhotoError("프로필 사진을 불러오지 못했어요.");
      });
    return () => { active = false; };
  }, [status, onLoadPhoto, savedPhoto]);

  const handlePhoto = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = "";
    setPreparing(true);
    setPhotoError("");
    try {
      const nextPhoto = await preparePhoto(file);
      setDraft((prev) => ({ ...prev, photo: nextPhoto, removePhoto: false }));
    } catch (error) {
      setPhotoError(error.message);
    } finally {
      setPreparing(false);
    }
  };

  React.useEffect(() => {
    if (editing) firstInput.current?.focus();
  }, [editing]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setDraft((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "", form: "" }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!changed || busy) return;

    const nextErrors = validateProfile(draft);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    const nextId = draft.userId.trim();
    setSaving(true);
    try {
      const changes = { userId: nextId, nickname: draft.nickname.trim() };
      if (draft.removePhoto) changes.removePhoto = true;
      else if (draft.photo) changes.photo = draft.photo;
      await onSave(changes);
      if (draft.removePhoto || draft.photo) setSavedPhoto(photo);
      setPhotoError("");
      setDraft(null);
      setNotice(nextId === userId
        ? "회원 정보를 저장했어요."
        : "저장했어요. 다음 로그인부터 새 아이디를 사용해 주세요.");
    } catch (error) {
      if (["PHOTO_TOO_LARGE", "INVALID_PHOTO"].includes(error.response?.data?.code)) {
        setPhotoError(error.response.data.message);
        return;
      }
      setErrors(profileFieldError(error, profileUpdateMessages) || {
        form: "저장하지 못했어요. 잠시 후 다시 시도해 주세요.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <ProfileAvatar
        nickname={nickname}
        photo={photo}
        editing={editing}
        busy={busy}
        onPick={handlePhoto}
        canReset={!!originalPhoto}
        reset={!!draft?.removePhoto}
        onReset={() => {
          setDraft((prev) => ({ ...prev, removePhoto: !prev.removePhoto }));
          setPhotoError("");
        }}
        error={photoError}
      />
      <form className="mypage-info" onSubmit={handleSubmit} aria-busy={busy}>
        <ProfileField
          title="아이디"
          name="userId"
          value={draft?.userId ?? userId}
          icon="profile-id"
          onChange={handleChange}
          disabled={!editing || busy}
          error={errors.userId}
          inputRef={firstInput}
        />
        <ProfileField
          title="닉네임"
          name="nickname"
          value={draft?.nickname ?? nickname}
          icon="profile-nickname"
          onChange={handleChange}
          disabled={!editing || busy}
          error={errors.nickname}
        />
        <div className="mypage-actions" data-editing={editing}>
          {status === "loading" && (
            <span className="mypage-status">회원 정보를 불러오는 중이에요.</span>
          )}
          {status === "guest" && (
            <>
              <span className="mypage-status">로그인하면 회원 정보를 확인할 수 있어요.</span>
              <a href="/login">로그인</a>
            </>
          )}
          {status === "error" && (
            <>
              <span className="mypage-error" role="alert">회원 정보를 불러오지 못했어요.</span>
              <Btn onClick={onRetry}>다시 시도</Btn>
            </>
          )}
          {notice && <span className="mypage-status" role="status">{notice}</span>}
          {errors.form && <span className="mypage-error" role="alert">{errors.form}</span>}
          {status === "ready" && !editing && (
            <Btn onClick={() => {
              setDraft({ userId, nickname });
              setNotice("");
            }}>
              <MyPageIcon name="pencil" />
              정보 수정
            </Btn>
          )}
          {editing && (
            <>
              <Btn disabled={busy} onClick={() => {
                setDraft(null);
                setErrors({});
                setPhotoError("");
              }}>
                취소
              </Btn>
              <Btn type="submit" disabled={!changed || busy}>
                {preparing ? "사진 처리 중…" : saving ? "저장 중…" : "저장"}
              </Btn>
            </>
          )}
        </div>
      </form>
    </>
  );
}

/* ========================================
   마이페이지
======================================== */

function MyPage({
  userId = "",
  nickname = "",
  profileImage = "",
  onLoadPhoto,
  achievements,
  status = "guest",
  onSave,
  onRetry,
}) {
  // 기존 업적 주소로 들어온 경우에만 업적 영역으로 이동
  React.useEffect(() => {
    if (window.location.hash === "#achievements") {
      document.getElementById("achievements")?.scrollIntoView();
    }
  }, []);

  return (
    <MyPageContainer className="mypage">
      {/* 메인 영역 */}
      <div className="mypage-main">
        {/* 페이지 제목 */}
        <div className="mypage-title-area">
          <SectionTitle
            icon={
              <foreignObject width="24" height="24">
                <MyPageIcon
                  name="user"
                  style={{ width: "100%", height: "100%" }}
                />
              </foreignObject>
            }
            title="마이페이지"
          />
          <div className="mypage-divider">
            <Divider />
          </div>
        </div>
        {/* 프로필 영역 */}
        <div className="mypage-content">
          <Panel
            as="section"
            className="mypage-panel"
            aria-label="사용자 프로필"
          >
            <ProfileForm
              profileImage={profileImage}
              onLoadPhoto={onLoadPhoto}
              userId={userId}
              nickname={nickname}
              status={status}
              onSave={onSave}
              onRetry={onRetry}
            />
          </Panel>
        </div>

        <div className="mypage-divider" role="separator">
          <Divider />
        </div>
        <Achievements achievements={achievements} />
      </div>
    </MyPageContainer>
  );
}

export default MyPage;
