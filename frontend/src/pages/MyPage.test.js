import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import MyPage from "./MyPage";
import { preparePhoto } from "../utils/profilePhoto";

jest.mock("../utils/profilePhoto", () => ({ preparePhoto: jest.fn() }));

const profile = { status: "ready", userId: "reader", nickname: "탐정" };
const field = (name) => screen.getByRole("textbox", { name });
const press = (name) => fireEvent.click(screen.getByRole("button", { name }));
const change = (name, value) => fireEvent.change(field(name), { target: { value } });

test("저장 전에는 원래 값을 유지하고 취소하면 입력을 되돌린다", () => {
  const onSave = jest.fn();
  render(<MyPage {...profile} onSave={onSave} />);
  expect(field("아이디")).toHaveValue("reader");
  expect(field("닉네임")).toBeDisabled();
  press("정보 수정");
  expect(field("아이디")).toHaveFocus();
  change("닉네임", "새탐정");
  press("취소");
  expect(field("닉네임")).toHaveValue("탐정");
  expect(onSave).not.toHaveBeenCalled();
});

test("아이디와 닉네임을 검증하고 중복 오류 후에도 입력을 유지한다", async () => {
  const onSave = jest.fn()
    .mockRejectedValueOnce({
      response: { data: { code: "DUPLICATE_USER_ID", message: "이미 사용 중인 아이디예요." } },
    })
    .mockRejectedValueOnce({
      response: { data: { code: "DUPLICATE_NICKNAME", message: "이미 사용 중인 닉네임이에요." } },
    })
    .mockResolvedValueOnce();
  const { rerender } = render(<MyPage {...profile} onSave={onSave} />);
  press("정보 수정");
  change("아이디", "  ");
  change("닉네임", "한");
  press("저장");
  expect(onSave).not.toHaveBeenCalled();
  expect(screen.getByText("아이디를 입력해 주세요.")).toBeInTheDocument();
  expect(screen.getByText("닉네임은 2~10자로 입력해 주세요.")).toBeInTheDocument();

  change("아이디", "taken");
  change("닉네임", "새탐정");
  press("저장");
  expect(await screen.findByRole("alert")).toHaveTextContent("아이디 중복으로 인해 수정할 수 없습니다.");
  expect(field("아이디")).toHaveAttribute("aria-invalid", "true");
  expect(field("아이디")).toHaveValue("taken");

  change("아이디", "  updated  ");
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  press("저장");
  expect(await screen.findByRole("alert")).toHaveTextContent("닉네임 중복으로 인해 수정할 수 없습니다.");
  expect(field("아이디")).toHaveAttribute("aria-invalid", "false");
  expect(field("닉네임")).toHaveValue("새탐정");
  expect(field("닉네임")).toHaveAttribute("aria-invalid", "true");
  change("닉네임", "  명탐정 ");
  press("저장");
  await waitFor(() => expect(field("아이디")).toBeDisabled());
  const saved = { userId: "updated", nickname: "명탐정" };
  expect(onSave).toHaveBeenLastCalledWith(saved);
  rerender(<MyPage {...profile} {...saved} onSave={onSave} />);
  expect(field("아이디")).toHaveValue("updated");
  expect(field("닉네임")).toHaveValue("명탐정");
  expect(screen.getByText(/다음 로그인부터/)).toBeInTheDocument();
});

test("비로그인 상태나 조회 실패 시 수정할 수 없으며 재시도할 수 있다", () => {
  const onRetry = jest.fn();
  const { rerender } = render(<MyPage status="guest" />);
  expect(screen.getByRole("link", { name: "로그인" })).toHaveAttribute("href", "/login");
  expect(screen.queryByRole("button", { name: "정보 수정" })).not.toBeInTheDocument();
  rerender(<MyPage status="error" onRetry={onRetry} />);
  press("다시 시도");
  expect(onRetry).toHaveBeenCalledTimes(1);
});

test("정보 수정 하나로 사진과 닉네임을 미리 보고 한 번에 저장한다", async () => {
  const onSave = jest.fn().mockResolvedValue();
  const file = new File(["input"], "photo.jpg", { type: "image/jpeg" });
  const image = new Blob(["preview"], { type: "image/png" });
  preparePhoto.mockResolvedValue(image);
  const { unmount } = render(<MyPage {...profile} onSave={onSave} />);
  const picker = () => screen.getByLabelText("프로필 사진 변경");
  const originalUrl = URL.createObjectURL;
  const originalRevoke = URL.revokeObjectURL;
  URL.createObjectURL = jest.fn(() => "blob:preview");
  URL.revokeObjectURL = jest.fn();
  try {
    expect(screen.queryByLabelText("프로필 사진 변경")).not.toBeInTheDocument();
    press("정보 수정");
    fireEvent.change(picker(), { target: { files: [file] } });
    expect(await screen.findByAltText("탐정 프로필")).toHaveAttribute("src", "blob:preview");
    press("취소");
    expect(screen.queryByAltText("탐정 프로필")).not.toBeInTheDocument();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:preview");
    expect(onSave).not.toHaveBeenCalled();

    press("정보 수정");
    fireEvent.change(picker(), { target: { files: [file] } });
    await screen.findByAltText("탐정 프로필");
    expect(screen.getByRole("button", { name: "저장" })).toBeEnabled();
    change("닉네임", "별빛");
    press("저장");
    await screen.findByRole("button", { name: "정보 수정" });
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith({ userId: "reader", nickname: "별빛", photo: image });
    press("정보 수정");
    fireEvent.click(screen.getByLabelText("기본 이미지 사용"));
    press("저장");
    await screen.findByRole("button", { name: "정보 수정" });
    expect(onSave).toHaveBeenLastCalledWith({ userId: "reader", nickname: "탐정", removePhoto: true });
  } finally {
    unmount();
    URL.createObjectURL = originalUrl;
    URL.revokeObjectURL = originalRevoke;
  }
});
