import { describe, expect, it } from "vitest";
import {
  acceptBreakingNewsTitleLines,
  breakingNewsTitleMaxCharsPerLine,
  buildBreakingNewsTitleLineBreakPrompt,
} from "./breaking-news-title-line-break";

const TITLE =
  "飲食料品の消費税を2年間1%にし、中低所得の働く人に支援金を配る法案";

describe("breakingNewsTitleMaxCharsPerLine", () => {
  it("3行のときは2行のときより1行に入る文字が多い", () => {
    expect(breakingNewsTitleMaxCharsPerLine(2)).toBe(17);
    expect(breakingNewsTitleMaxCharsPerLine(3)).toBe(21);
  });
});

describe("buildBreakingNewsTitleLineBreakPrompt", () => {
  it("改行を外したタイトルと行ごとの文字数の上限を入れる", () => {
    const prompt = buildBreakingNewsTitleLineBreakPrompt("一行目\n 二行目");
    expect(prompt).toContain("一行目二行目");
    expect(prompt).toContain("1行17文字まで");
    expect(prompt).toContain("1行21文字まで");
    expect(prompt).not.toContain("前回の案");
  });

  it("作り直すときは前回の案が使えなかった理由を入れる", () => {
    const prompt = buildBreakingNewsTitleLineBreakPrompt(
      TITLE,
      "タイトルの1行目が長すぎて画像に収まりません"
    );
    expect(prompt).toContain("前回の案は使えませんでした");
    expect(prompt).toContain("タイトルの1行目が長すぎて画像に収まりません");
  });
});

describe("acceptBreakingNewsTitleLines", () => {
  it("改行を入れただけで画像に収まるなら改行区切りで返す", () => {
    expect(
      acceptBreakingNewsTitleLines(TITLE, [
        "飲食料品の消費税を2年間1%にし、",
        " 中低所得の働く人に支援金を配る法案",
      ])
    ).toEqual({
      ok: true,
      title:
        "飲食料品の消費税を2年間1%にし、\n中低所得の働く人に支援金を配る法案",
    });
  });

  it("元のタイトルに改行が入っていても、つなげて同じなら受け入れる", () => {
    expect(
      acceptBreakingNewsTitleLines("あい\nうえ", ["あ", "いうえ"])
    ).toEqual({ ok: true, title: "あ\nいうえ" });
  });

  it("改行した位置の空白は、どちらの行に残っても消えても受け入れる", () => {
    for (const lines of [
      ["AI ", "法案"],
      ["AI", " 法案"],
      ["AI", "法案"],
    ]) {
      expect(acceptBreakingNewsTitleLines("AI 法案", lines)).toEqual({
        ok: true,
        title: "AI\n法案",
      });
    }
  });

  it("行の中の空白が変わっていれば受け入れない", () => {
    expect(acceptBreakingNewsTitleLines("AI 法案", ["AI法案"]).ok).toBe(false);
  });

  it("文字が変わっていれば理由を返す", () => {
    expect(
      acceptBreakingNewsTitleLines(TITLE, [
        "飲食料品の消費税を2年間1%に、",
        "中低所得の働く人に支援金を配る法案",
      ])
    ).toEqual({
      ok: false,
      error:
        "元のタイトルから文字が変わっています。改行の位置だけを変えてください",
    });
  });

  it("4行以上・空・画像に収まらない行があれば理由を返す", () => {
    expect(
      acceptBreakingNewsTitleLines("あいうえ", ["あ", "い", "う", "え"])
    ).toEqual({ ok: false, error: "タイトルは3行以内にしてください" });
    expect(acceptBreakingNewsTitleLines(" ", [" "])).toEqual({
      ok: false,
      error: "タイトルを入力してください",
    });
    const long = "あ".repeat(18);
    expect(acceptBreakingNewsTitleLines(`${long}い`, [long, "い"])).toEqual({
      ok: false,
      error:
        "タイトルの1行目が長すぎて画像に収まりません。改行を入れてください",
    });
  });
});
