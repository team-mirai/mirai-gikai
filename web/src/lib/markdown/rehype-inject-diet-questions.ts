import type { Element, ElementContent, Root, RootContent } from "hast";
import type { Plugin } from "unified";

export interface RehypeInjectDietQuestionsOptions {
  /** 「国会での質疑」のセクションとして差し込むタグ名 */
  sectionTagName: string;
  /** 記事の項目の下に差し込むリンクのタグ名。項目ごとに1つ置き、questionIds をカンマ区切りの props で渡す */
  linkTagName: string;
  /** 問題ごとの、リンクを置く見出しの文言 */
  links: { questionId: string; headingTexts: string[] }[];
}

const FAQ_HEADING = "よくある質問";

/** 前後の空白と、先頭の絵文字や記号を除く */
export function normalizeHeadingText(text: string): string {
  return text
    .trim()
    .replace(/^[^\p{L}\p{N}]+/u, "")
    .trim();
}

function textOf(node: RootContent | ElementContent): string {
  if (node.type === "text") return node.value;
  if (node.type === "element") return node.children.map(textOf).join("");
  return "";
}

function isElement(node: RootContent | ElementContent, tagName: string) {
  return node.type === "element" && node.tagName === tagName;
}

function element(tagName: string, properties = {}): Element {
  return { type: "element", tagName, properties, children: [] };
}

/**
 * rehypeWrapSections の後に使う。options を渡さなければ何もしない。「よくある質問」のセクションのすぐ後に「国会での質疑」の
 * セクションを差し込み、見出しの文言が一致する項目の最後に、その項目に紐づく問題へのリンクをまとめて1つ差し込む。
 */
export const rehypeInjectDietQuestions: Plugin<
  [RehypeInjectDietQuestionsOptions | undefined],
  Root
> = (options) => {
  if (!options) return;
  const { sectionTagName, linkTagName, links } = options;
  return (tree: Root) => {
    const questionIdsByHeading = new Map<string, string[]>();
    for (const { questionId, headingTexts } of links) {
      for (const text of headingTexts) {
        const key = normalizeHeadingText(text);
        const ids = questionIdsByHeading.get(key) ?? [];
        // 正規化すると同じになる見出しを1つの問題が複数持っていても、リンクは1件にする
        if (!ids.includes(questionId)) {
          questionIdsByHeading.set(key, [...ids, questionId]);
        }
      }
    }

    for (const section of tree.children) {
      if (section.type !== "element" || section.tagName !== "section") {
        continue;
      }
      section.children = injectLinks(
        section.children,
        questionIdsByHeading,
        linkTagName
      );
    }

    const faqIndex = tree.children.findIndex(
      (child) =>
        child.type === "element" &&
        child.tagName === "h2" &&
        normalizeHeadingText(textOf(child)).includes(FAQ_HEADING)
    );
    const faqSectionIndex = tree.children.findIndex(
      (child, i) => i > faqIndex && child.type === "element"
    );
    const insertAt =
      faqIndex === -1
        ? tree.children.length
        : faqSectionIndex !== -1 &&
            isElement(tree.children[faqSectionIndex], "section")
          ? faqSectionIndex + 1
          : faqIndex + 1;
    tree.children.splice(insertAt, 0, element(sectionTagName));
  };
};

function injectLinks(
  children: ElementContent[],
  questionIdsByHeading: Map<string, string[]>,
  linkTagName: string
): ElementContent[] {
  const result: ElementContent[] = [];
  let pending: string[] = [];

  const flush = () => {
    if (pending.length > 0) {
      result.push(element(linkTagName, { questionIds: pending.join(",") }));
    }
    pending = [];
  };

  for (const child of children) {
    if (isElement(child, "h3")) {
      flush();
      pending =
        questionIdsByHeading.get(normalizeHeadingText(textOf(child))) ?? [];
    }
    result.push(child);
  }
  flush();

  return result;
}
