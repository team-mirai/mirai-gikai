import { normalizeHeadingText } from "@mirai-gikai/shared/diet-questions/heading-text";

const H3_PATTERN = /^ {0,3}###[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/;
const FENCE_PATTERN = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const FAQ_HEADING_PATTERN = /^Q[.．]/;

/** 公開サイトで表示される見出しの文言と揃えるため、リンク・強調・コードの記法を外す */
function stripInlineMarkdown(text: string): string {
  return text
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/(\*\*|__|~~|`)/g, "")
    .replace(/(\*|_)(\S(?:.*?\S)?)\1/g, "$2")
    .trim();
}

/**
 * 記事の Markdown から、国会での質疑のリンクを置ける見出し（###）の文言を記事の順に返す。
 * 「よくある質問」の Q. の見出しと、コードブロックの中は除く。正規化して同じになる見出しは最初の1つだけ返す。
 */
export function extractArticleHeadings(markdown: string): string[] {
  const headings: string[] = [];
  const seen = new Set<string>();
  let fence: string | null = null;

  for (const line of markdown.split(/\r?\n/)) {
    const fenceMatch = line.match(FENCE_PATTERN);
    if (fenceMatch) {
      const [, marker, rest] = fenceMatch;
      if (fence === null) {
        fence = marker;
        continue;
      }
      // 閉じるフェンスは、開いたものと同じ記号で同じ長さ以上、後ろは空白だけ
      if (
        marker[0] === fence[0] &&
        marker.length >= fence.length &&
        rest.trim() === ""
      ) {
        fence = null;
        continue;
      }
    }
    if (fence !== null) continue;

    const match = line.match(H3_PATTERN);
    if (!match) continue;
    const text = stripInlineMarkdown(match[1]);
    const key = normalizeHeadingText(text);
    if (key === "" || FAQ_HEADING_PATTERN.test(key) || seen.has(key)) {
      continue;
    }
    seen.add(key);
    headings.push(text);
  }

  return headings;
}

/**
 * 問題に保存した見出しの文言を、記事の見出しと突き合わせる。
 * selected は一致した記事の見出し（記事の順）、missing は記事に見つからない保存済みの文言。
 */
export function matchSavedHeadings(
  savedTexts: string[],
  articleHeadings: string[]
): { selected: string[]; missing: string[] } {
  const savedKeys = new Set(savedTexts.map(normalizeHeadingText));
  const articleKeys = new Set(articleHeadings.map(normalizeHeadingText));

  return {
    selected: articleHeadings.filter((heading) =>
      savedKeys.has(normalizeHeadingText(heading))
    ),
    missing: savedTexts.filter(
      (text) => !articleKeys.has(normalizeHeadingText(text))
    ),
  };
}
