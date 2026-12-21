/**
 * 記事の見出しと、国会での質疑の問題に保存した見出しの文言を突き合わせるための正規化。
 * 前後の空白と、先頭の絵文字や記号を除く。
 */
export function normalizeHeadingText(text: string): string {
  return text
    .trim()
    .replace(/^[^\p{L}\p{N}]+/u, "")
    .trim();
}
