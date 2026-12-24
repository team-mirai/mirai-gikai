import { describe, expect, it } from "vitest";
import { matchSavedHeadings } from "./match-saved-headings";

describe("matchSavedHeadings", () => {
  const headings = ["🔍 許可が必要です", "情報は消します", "国会での議論"];

  it("先頭の絵文字や空白の違いを無視して記事の見出しと突き合わせる", () => {
    expect(
      matchSavedHeadings([" 国会での議論", "許可が必要です"], headings)
    ).toEqual({
      selected: ["🔍 許可が必要です", "国会での議論"],
      missing: [],
    });
  });

  it("記事に見つからない文言を missing に返す", () => {
    expect(
      matchSavedHeadings(["消えた見出し", "情報は消します"], headings)
    ).toEqual({
      selected: ["情報は消します"],
      missing: ["消えた見出し"],
    });
  });
});
