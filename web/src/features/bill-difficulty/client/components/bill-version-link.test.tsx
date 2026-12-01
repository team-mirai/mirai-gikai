// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BillVersionLink } from "./bill-version-link";

const setDifficultyLevelMock = vi.hoisted(() => vi.fn());
// Server Action はブラウザから見ると通信なので、届く中身だけを差し替える。
vi.mock("../../server/actions/set-difficulty-level", () => ({
  setDifficultyLevel: setDifficultyLevelMock,
}));

const assign = vi.fn();

beforeEach(() => {
  setDifficultyLevelMock.mockReset();
  setDifficultyLevelMock.mockResolvedValue(undefined);
  assign.mockReset();
  vi.stubGlobal("location", { href: "http://localhost/bills/b1", assign });
});

describe("BillVersionLink", () => {
  it("検索エンジン向けに、その版の URL を href に持つ", () => {
    render(
      <BillVersionLink billId="b1" level="hard">
        詳しい版
      </BillVersionLink>
    );
    expect(screen.getByRole("link", { name: "詳しい版" })).toHaveAttribute(
      "href",
      "/bills/b1/detailed"
    );
  });

  it("押すと説明の詳しさをその版に合わせてから移る", async () => {
    const user = userEvent.setup();
    render(
      <BillVersionLink billId="b1" level="normal">
        やさしい版
      </BillVersionLink>
    );

    await user.click(screen.getByRole("link", { name: "やさしい版" }));

    await waitFor(() => expect(assign).toHaveBeenCalledWith("/bills/b1"));
    expect(setDifficultyLevelMock).toHaveBeenCalledWith("normal");
  });

  it("修飾キー付きのクリック（新しいタブで開く等）はブラウザに任せる", async () => {
    const user = userEvent.setup();
    render(
      <BillVersionLink billId="b1" level="hard">
        詳しい版
      </BillVersionLink>
    );

    await user.keyboard("{Control>}");
    await user.click(screen.getByRole("link", { name: "詳しい版" }));
    await user.keyboard("{/Control}");

    expect(setDifficultyLevelMock).not.toHaveBeenCalled();
    expect(assign).not.toHaveBeenCalled();
  });
});
