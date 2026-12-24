import { normalizeHeadingText } from "@mirai-gikai/shared/diet-questions/heading-text";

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
