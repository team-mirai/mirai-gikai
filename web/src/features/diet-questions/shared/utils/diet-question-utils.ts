import { HOUSE_LABELS } from "@/features/bills/shared/types";
import type { DietExchange, DietExchangeQuestioner } from "../types";

export const MIRAI_PARTY = "チームみらい";

/** 論点ごとに吹き出しで見せるやり取りの数 */
export const SHOWN_EXCHANGE_COUNT = 3;

export type Questioner = {
  name: string;
  party: string | null;
  imageUrl: string | null;
};

/** 論点ぜんぶのやり取りの件数を足し合わせる */
export function countExchanges(
  questions: { exchange_questioners: unknown[] }[]
): number {
  return questions.reduce((sum, q) => sum + q.exchange_questioners.length, 0);
}

/**
 * 吹き出しで見せるやり取りを選ぶ。チームみらいの議員のやり取りを先に置き、
 * 残りを表示順の先頭から埋める。どちらも表示順に並んでいる前提
 */
export function pickShownExchanges<T extends { id: string }>(
  headExchanges: T[],
  miraiExchanges: T[]
): T[] {
  const miraiIds = new Set(miraiExchanges.map((x) => x.id));
  return [
    ...miraiExchanges,
    ...headExchanges.filter((x) => !miraiIds.has(x.id)),
  ].slice(0, SHOWN_EXCHANGE_COUNT);
}

/**
 * 質問した議員を重複なく返す。チームみらいの議員を先頭に、あとは質問の多い順に並べる。
 */
export function listQuestioners(
  exchanges: DietExchangeQuestioner[]
): Questioner[] {
  const byName = new Map<
    string,
    Questioner & { count: number; first: number }
  >();
  exchanges.forEach((x, i) => {
    const current = byName.get(x.questioner_name);
    if (current) {
      current.count++;
      return;
    }
    byName.set(x.questioner_name, {
      name: x.questioner_name,
      party: x.questioner_party,
      imageUrl: x.questioner_image_url,
      count: 1,
      first: i,
    });
  });

  return [...byName.values()]
    .sort(
      (a, b) =>
        Number(b.party === MIRAI_PARTY) - Number(a.party === MIRAI_PARTY) ||
        b.count - a.count ||
        a.first - b.first
    )
    .map(({ name, party, imageUrl }) => ({ name, party, imageUrl }));
}

/** 箇条書きの要約を行ごとに分け、先頭の記号と空行を除く */
export function splitSummaryLines(summary: string): string[] {
  return summary
    .split("\n")
    .map((line) => line.replace(/^\s*[-・*]\s*/, "").trim())
    .filter((line) => line.length > 0);
}

export function dietQuestionAnchorId(questionId: string): string {
  return `diet-question-${questionId}`;
}

/** 会議の日付（YYYY-MM-DD）を「11月6日」の形にする */
export function formatMeetingDate(date: string): string {
  const [, month, day] = date.split("-").map(Number);
  return `${month}月${day}日`;
}

/** やり取りの会議を「11月6日 衆議院内閣委員会」の形にする */
export function formatMeetingLabel(
  exchange: Pick<DietExchange, "meeting_date" | "house" | "meeting_name">
): string {
  return `${formatMeetingDate(exchange.meeting_date)} ${HOUSE_LABELS[exchange.house]}${exchange.meeting_name}`;
}
