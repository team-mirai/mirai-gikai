import rehypeStringify from "rehype-stringify";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { describe, expect, it } from "vitest";
import {
  type RehypeInjectDietQuestionsOptions,
  rehypeInjectDietQuestions,
} from "./rehype-inject-diet-questions";
import { rehypeWrapSections } from "./rehype-wrap-sections";

async function render(
  markdown: string,
  links: RehypeInjectDietQuestionsOptions["links"]
) {
  const result = await unified()
    .use(remarkParse)
    .use(remarkRehype)
    .use(rehypeWrapSections)
    .use(rehypeInjectDietQuestions, {
      sectionTagName: "DietSection",
      linkTagName: "DietLink",
      links,
    })
    .use(rehypeStringify)
    .process(markdown);
  return String(result).replace(/\n/g, "");
}

const article = `## 📝 法律のポイント

### 前もって裁判官の許可が必要です

許可の説明

### 関係ない情報は消します

消去の説明

## ❓ よくある質問

### Q. 警察はどんな事件でも調べられるの？

答え

## 🏛 審議の状況

状況`;

describe("rehypeInjectDietQuestions", () => {
  it("「よくある質問」のセクションのすぐ後にセクションを差し込む", async () => {
    const html = await render(article, []);

    expect(html).toContain(
      "答え</p></section><DietSection></DietSection><h2>🏛 審議の状況</h2>"
    );
  });

  it("「よくある質問」がなければ最後に差し込む", async () => {
    const html = await render("## 概要\n\n本文", []);

    expect(html).toBe(
      "<h2>概要</h2><section><p>本文</p></section><DietSection></DietSection>"
    );
  });

  it("見出しの文言が一致する項目の最後に、その問題へのリンクを差し込む", async () => {
    const html = await render(article, [
      { questionId: "q1", headingTexts: ["前もって裁判官の許可が必要です"] },
    ]);

    expect(html).toContain(
      '<p>許可の説明</p><DietLink questionIds="q1"></DietLink><h3>関係ない情報は消します</h3>'
    );
  });

  it("セクションの最後の項目なら、セクションの終わりに差し込む", async () => {
    const html = await render(article, [
      {
        questionId: "q2",
        headingTexts: ["Q. 警察はどんな事件でも調べられるの？"],
      },
    ]);

    expect(html).toContain(
      '<p>答え</p><DietLink questionIds="q2"></DietLink></section>'
    );
  });

  it("同じ見出しに複数の問題が紐づくときは、リンクを1つにまとめて渡した順に並べる", async () => {
    const html = await render(article, [
      { questionId: "q1", headingTexts: ["関係ない情報は消します"] },
      { questionId: "q2", headingTexts: ["関係ない情報は消します"] },
    ]);

    expect(html).toContain(
      '<p>消去の説明</p><DietLink questionIds="q1,q2"></DietLink></section>'
    );
  });

  it("1つの問題が正規化すると同じになる見出しを複数持っていても、リンクには1回だけ入れる", async () => {
    const html = await render(article, [
      {
        questionId: "q1",
        headingTexts: [
          "関係ない情報は消します",
          "✅ 関係ない情報は消します",
          "関係ない情報は消します",
        ],
      },
      { questionId: "q2", headingTexts: ["関係ない情報は消します"] },
    ]);

    expect(html).toContain('<DietLink questionIds="q1,q2"></DietLink>');
  });

  it("見出しの前後の空白と先頭の絵文字は無視して比べ、一致しない見出しには何もしない", async () => {
    const html = await render(
      "## 概要\n\n### ✅  許可が必要です \n\n本文\n\n### 別の見出し\n\n本文2",
      [
        { questionId: "q1", headingTexts: ["許可が必要です"] },
        { questionId: "q3", headingTexts: ["記事にない見出し"] },
      ]
    );

    expect(html).toContain(
      '<p>本文</p><DietLink questionIds="q1"></DietLink><h3>別の見出し</h3>'
    );
    expect(html).not.toContain("q3");
  });
});
