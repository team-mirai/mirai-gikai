// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DifficultySelector } from "./difficulty-selector";

const usePathnameMock = vi.hoisted(() => vi.fn());
const setDifficultyLevelMock = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ usePathname: usePathnameMock }));
// Server Action はブラウザから見ると通信なので、届く中身だけを差し替える。
vi.mock("../../server/actions/set-difficulty-level", () => ({
  setDifficultyLevel: setDifficultyLevelMock,
}));

beforeEach(() => {
  usePathnameMock.mockReturnValue("/");
  setDifficultyLevelMock.mockReset();
  setDifficultyLevelMock.mockResolvedValue(undefined);
  vi.unstubAllGlobals();
});

/*
  切り替えたあとに押す先が変わったように見えるのを避けるため、
  文言は難易度によらず「説明をもっと詳しく」で固定する。
  ここではその固定と、トグルのオンオフが難易度に対応することを見る。
*/
describe("DifficultySelector", () => {
  it("normalでもhardでも同じラベルを出す", () => {
    const { unmount } = render(<DifficultySelector currentLevel="normal" />);
    expect(screen.getByText("説明をもっと")).toBeInTheDocument();
    expect(screen.getByText("詳しく")).toBeInTheDocument();
    unmount();

    render(<DifficultySelector currentLevel="hard" />);
    expect(screen.getByText("説明をもっと")).toBeInTheDocument();
    expect(screen.getByText("詳しく")).toBeInTheDocument();
  });

  it("hardのときだけトグルがオンになる", () => {
    const { unmount } = render(<DifficultySelector currentLevel="normal" />);
    expect(
      screen.getByRole("switch", { name: "説明をもっと詳しく" })
    ).not.toBeChecked();
    unmount();

    render(<DifficultySelector currentLevel="hard" />);
    expect(
      screen.getByRole("switch", { name: "説明をもっと詳しく" })
    ).toBeChecked();
  });
});

describe("DifficultySelector（議案詳細ページ）", () => {
  it("詳しい版の URL では、設定がやさしい版でもトグルをオンにする", () => {
    usePathnameMock.mockReturnValue("/bills/b1/detailed");
    render(<DifficultySelector currentLevel="normal" />);
    expect(
      screen.getByRole("switch", { name: "説明をもっと詳しく" })
    ).toBeChecked();
  });

  it("切り替えると設定を保存し、その版の URL へ移る", async () => {
    usePathnameMock.mockReturnValue("/bills/b1/detailed");
    const assign = vi.fn();
    vi.stubGlobal("location", {
      href: "http://localhost/bills/b1/detailed",
      assign,
    });
    const user = userEvent.setup();
    render(<DifficultySelector currentLevel="hard" />);

    await user.click(
      screen.getByRole("switch", { name: "説明をもっと詳しく" })
    );

    await waitFor(() => expect(assign).toHaveBeenCalledWith("/bills/b1"));
    expect(setDifficultyLevelMock).toHaveBeenCalledWith("normal");
  });

  it("保存に失敗したら表示中の版に戻す", async () => {
    usePathnameMock.mockReturnValue("/bills/b1/detailed");
    setDifficultyLevelMock.mockRejectedValue(new Error("network"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const user = userEvent.setup();
    render(<DifficultySelector currentLevel="normal" />);
    const toggle = screen.getByRole("switch", { name: "説明をもっと詳しく" });

    await user.click(toggle);

    await waitFor(() => expect(toggle).toBeChecked());
    expect(toggle).toBeEnabled();
  });
});
