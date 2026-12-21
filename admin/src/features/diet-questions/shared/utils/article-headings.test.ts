import { describe, expect, it } from "vitest";
import { extractArticleHeadings, matchSavedHeadings } from "./article-headings";

const article = `# 題名

## 📝 法律のポイント

### 🔍 前もって裁判官の許可が必要です

本文

### **関係ない情報**は消します ###

#### 小見出しは対象外

\`\`\`
### コードの中は対象外
\`\`\`

## ❓ よくある質問

### Q. 警察はどんな事件でも調べられるの？

### [国会](https://example.com)での議論

### 🔍 前もって裁判官の許可が必要です
`;

describe("extractArticleHeadings", () => {
  it("### の見出しを記事の順に返し、記法を外す", () => {
    expect(extractArticleHeadings(article)).toEqual([
      "🔍 前もって裁判官の許可が必要です",
      "関係ない情報は消します",
      "国会での議論",
    ]);
  });

  it("Q. の見出し・コードブロックの中・重複は除く", () => {
    const headings = extractArticleHeadings(article);

    expect(headings).not.toContain("Q. 警察はどんな事件でも調べられるの？");
    expect(headings).not.toContain("コードの中は対象外");
    expect(headings).toHaveLength(3);
  });

  it("* や _ の強調の記法も外す", () => {
    expect(
      extractArticleHeadings("### *強調*の見出し\n### _下線_の見出し")
    ).toEqual(["強調の見出し", "下線の見出し"]);
  });

  it("後ろに文字のあるフェンスは閉じるフェンスとみなさない", () => {
    const markdown = ["~~~", "~~~text", "### 偽", "~~~", "", "### 本物"].join(
      "\n"
    );

    expect(extractArticleHeadings(markdown)).toEqual(["本物"]);
  });

  it("見出しがなければ空配列を返す", () => {
    expect(extractArticleHeadings("")).toEqual([]);
    expect(extractArticleHeadings("## 大見出しだけ\n\n本文")).toEqual([]);
  });

  it("CRLF の改行でも見出しを拾う", () => {
    expect(
      extractArticleHeadings("### 一つ目\r\n本文\r\n### 二つ目\r\n")
    ).toEqual(["一つ目", "二つ目"]);
  });
});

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
