import { render, screen, within } from "@testing-library/react";
import Achievements from "./Achievements";
import MyPage from "./MyPage";

test("마이페이지에서 프로필과 구분선 다음에 업적 목록을 바로 표시한다", () => {
  const achievements = [{ id: 1, name: "첫 단서", achieved: true }];
  render(<MyPage achievements={achievements} />);

  const profile = screen.getByRole("region", { name: "사용자 프로필" });
  const divider = screen.getByRole("separator");
  const section = screen.getByRole("region", { name: "업적 목록" });
  expect(profile.compareDocumentPosition(divider)).toBe(
    Node.DOCUMENT_POSITION_FOLLOWING
  );
  expect(divider.compareDocumentPosition(section)).toBe(
    Node.DOCUMENT_POSITION_FOLLOWING
  );
  expect(within(section).getByText("첫 단서")).toBeInTheDocument();
  expect(screen.queryByText("업적 보기")).not.toBeInTheDocument();
});

test("미달성 업적의 이름은 숨기고 달성하면 같은 자리에 표시한다", () => {
  const first = { id: 1, name: "첫 단서", achieved: true };
  const second = { id: 2, name: "비밀의 열쇠", achieved: false };
  const { rerender } = render(<Achievements achievements={[first, second]} />);

  expect(screen.getByRole("status")).toHaveTextContent(/달성\s*1\s*\/\s*2/);
  expect(screen.getByText("첫 단서")).toBeInTheDocument();
  expect(screen.getByText("???")).toBeInTheDocument();
  expect(screen.queryByText("비밀의 열쇠")).not.toBeInTheDocument();

  rerender(
    <Achievements achievements={[first, { ...second, achieved: true }]} />
  );

  expect(screen.getByRole("status")).toHaveTextContent(/달성\s*2\s*\/\s*2/);
  expect(screen.getAllByRole("listitem")[1]).toHaveTextContent("비밀의 열쇠");
  expect(screen.queryByText("???")).not.toBeInTheDocument();
});

test("빈 목록이면 예시 업적을 채우지 않고 0 / 0으로 표시한다", () => {
  render(<Achievements achievements={[]} />);
  expect(screen.getByRole("status")).toHaveTextContent(/달성\s*0\s*\/\s*0/);
  expect(screen.queryAllByRole("listitem")).toHaveLength(0);
});
