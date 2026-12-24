import { describe, expect, it } from "vitest";
import { extractArticleHeadings } from "./article-headings";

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

  it("強調の記法は外し、強調でないアンダースコアは残す", () => {
    expect(
      extractArticleHeadings(
        "### *強調*の見出し\n\n### _下線_の見出し\n\n### foo_bar_baz"
      )
    ).toEqual(["強調の見出し", "_下線_の見出し", "foo_bar_baz"]);
  });

  it("info string にバッククォートを含む行はフェンスとみなさない", () => {
    expect(extractArticleHeadings("```a`b\n\n### 本物")).toEqual(["本物"]);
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
