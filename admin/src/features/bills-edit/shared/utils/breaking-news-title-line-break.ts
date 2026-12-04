import {
  BREAKING_NEWS_TITLE_MAX_LINES,
  BREAKING_NEWS_TITLE_REGULAR_MAX_LINES,
  breakingNewsTitleMaxEm,
  validateBreakingNewsTitle,
} from "./breaking-news-image";
import { estimateLineWidthInEm, HALF_WIDTH_RATIO } from "./share-image";

/** その行数のとき、全角文字なら1行に何文字まで入るか */
export function breakingNewsTitleMaxCharsPerLine(lineCount: number): number {
  return Math.floor(
    breakingNewsTitleMaxEm(lineCount) / estimateLineWidthInEm("あ")
  );
}

/** previousError は前回の案が使えなかった理由。作り直すときに伝える */
export function buildBreakingNewsTitleLineBreakPrompt(
  title: string,
  previousError?: string
): string {
  const regularLines = BREAKING_NEWS_TITLE_REGULAR_MAX_LINES;
  const maxLines = BREAKING_NEWS_TITLE_MAX_LINES;
  const prompt = `X に投稿する画像に、次のタイトルを載せます。読みやすい位置で改行してください。

<title>
${joinTitleLines(title)}
</title>

# ルール
- 文字は足さない・消さない・言い換えない。改行を入れる位置だけを決める
- 単語や数字・「〇〇法」などの固有名詞の途中では切らない。助詞や読点の後など、意味の切れ目で切る
- 1行の長さは、全角1文字・半角英数字${HALF_WIDTH_RATIO}文字として数える
- ${regularLines}行までに収めるなら1行${breakingNewsTitleMaxCharsPerLine(regularLines)}文字まで。収まらないときだけ${maxLines}行までにし、1行${breakingNewsTitleMaxCharsPerLine(maxLines)}文字まで
- 1行で収まるなら1行のままでよい
- 行の長さがなるべく揃うようにする`;
  if (!previousError) return prompt;
  return `${prompt}

# 前回の案は使えませんでした
${previousError}`;
}

/** 改行と、行頭・行末の空白を除いて1行につなげる。行の中の空白は残す */
function joinTitleLines(title: string): string {
  return title.trim().replace(/\s*\n\s*/g, "");
}

/**
 * 各行を元のタイトルの頭から順に照らし合わせ、改行を入れただけかを確かめる。
 * 改行した位置の空白は消えてもよいが、行の中の空白が変わっていれば false
 */
function isSameTitleWithLineBreaks(title: string, lines: string[]): boolean {
  const original = joinTitleLines(title);
  let position = 0;
  const skipWhitespace = () => {
    while (/\s/.test(original[position] ?? "")) position++;
  };
  for (const line of lines.map((l) => l.trim()).filter(Boolean)) {
    skipWhitespace();
    if (!original.startsWith(line, position)) return false;
    position += line.length;
  }
  skipWhitespace();
  return position === original.length;
}

export type BreakingNewsTitleLineBreakResult =
  | { ok: true; title: string }
  | { ok: false; error: string };

/**
 * LLM が返した行が、元のタイトルに改行を入れただけで、画像に収まるかを確かめる。
 * 使えるなら改行で区切った文字列を、使えなければ理由を返す
 */
export function acceptBreakingNewsTitleLines(
  title: string,
  lines: string[]
): BreakingNewsTitleLineBreakResult {
  if (!isSameTitleWithLineBreaks(title, lines)) {
    return {
      ok: false,
      error:
        "元のタイトルから文字が変わっています。改行の位置だけを変えてください",
    };
  }
  const validation = validateBreakingNewsTitle(lines.join("\n"));
  if (!validation.ok) return validation;
  return { ok: true, title: validation.lines.join("\n") };
}
