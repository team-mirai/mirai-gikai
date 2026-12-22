import type { PublishedDietQuestion } from "../types";

/** 写真のない質問者のアイコンの色の数（globals.css の --color-diet-speaker-1〜6） */
export const SPEAKER_COLOR_COUNT = 6;

/**
 * 写真のない質問者のアイコンの色を、名前から決める。
 * 同じ議員はページのどこでも同じ色になる。返す値は 0 から SPEAKER_COLOR_COUNT - 1。
 */
export function speakerColorIndex(name: string): number {
  let hash = 0;
  for (const ch of name) {
    hash = (hash * 31 + (ch.codePointAt(0) ?? 0)) >>> 0;
  }
  return hash % SPEAKER_COLOR_COUNT;
}

export type PortraitSource = "kantei" | "team-mirai";

export type PortraitCredit = {
  name: string;
  source: PortraitSource;
};

/** 国会超速報の顔写真の URL から、元の写真の出どころを判定する */
export function portraitSource(imageUrl: string): PortraitSource | null {
  if (imageUrl.includes("/speakers/kantei/")) return "kantei";
  if (imageUrl.includes("/speakers/team-mirai/")) return "team-mirai";
  return null;
}

export type Speaker = {
  name: string;
  imageUrl: string | null;
};

/** 質疑に出てくる質問者と答弁者を、出てきた順に並べる */
export function listSpeakers(questions: PublishedDietQuestion[]): Speaker[] {
  return questions.flatMap((q) => [
    ...q.exchanges.flatMap((x) => [
      { name: x.questioner_name, imageUrl: x.questioner_image_url },
      { name: x.answerer_name, imageUrl: x.answerer_image_url },
    ]),
    ...q.exchange_questioners.map((x) => ({
      name: x.questioner_name,
      imageUrl: x.questioner_image_url,
    })),
  ]);
}

/**
 * ページに出す顔写真の出典を、写真のある発言者ごとに1つずつ、出てきた順に返す。
 * 出どころが分からない URL の写真は載せない。
 */
export function listPortraitCredits(speakers: Speaker[]): PortraitCredit[] {
  const credits = new Map<string, PortraitCredit>();
  for (const { name, imageUrl } of speakers) {
    if (!imageUrl || credits.has(name)) continue;
    const source = portraitSource(imageUrl);
    if (source) credits.set(name, { name, source });
  }
  return [...credits.values()];
}
