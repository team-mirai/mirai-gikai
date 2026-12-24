import { normalizeHeadingText } from "@mirai-gikai/shared/diet-questions/heading-text";
import { toString as mdastToString } from "mdast-util-to-string";
import remarkParse from "remark-parse";
import { unified } from "unified";

const FAQ_HEADING_PATTERN = /^Q[.．]/;

/**
 * 記事の Markdown から、国会での質疑のリンクを置ける見出し（###）の文言を記事の順に返す。
 * 公開サイトと同じく remark で解釈し、最上位の ### だけを対象に、表示される文字列を返す。
 * 「よくある質問」の Q. の見出しは除き、正規化して同じになる見出しは最初の1つだけ返す。
 */
export function extractArticleHeadings(markdown: string): string[] {
  const tree = unified().use(remarkParse).parse(markdown);
  const headings: string[] = [];
  const seen = new Set<string>();

  for (const node of tree.children) {
    if (node.type !== "heading" || node.depth !== 3) continue;
    const text = mdastToString(node, {
      includeImageAlt: false,
      includeHtml: false,
    }).trim();
    const key = normalizeHeadingText(text);
    if (key === "" || FAQ_HEADING_PATTERN.test(key) || seen.has(key)) {
      continue;
    }
    seen.add(key);
    headings.push(text);
  }

  return headings;
}
