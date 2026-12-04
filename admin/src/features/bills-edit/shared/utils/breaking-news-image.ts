import {
  BILL_PROPOSAL_TYPE_LABELS,
  type BillProposalType,
} from "@mirai-gikai/shared/bill-proposal-type/labels";
import { isMiraiStancePublished } from "@mirai-gikai/shared/mirai-stance/publish-schedule";
import type { OriginatingHouse } from "@/features/bills/shared/types";
import { HOUSE_LABELS } from "@/features/bills/shared/types";
import {
  type MiraiStance,
  STANCE_TYPE_LABELS,
} from "@/features/mirai-stance/shared/types";
import { estimateLineWidthInEm, splitShareImageTitle } from "./share-image";

export const BREAKING_NEWS_RESULTS = ["成立", "可決", "否決", "廃案"] as const;
export type BreakingNewsResult = (typeof BREAKING_NEWS_RESULTS)[number];

/** 否決・廃案は「止まった段」に×を付ける */
const STOPPED_RESULTS: readonly BreakingNewsResult[] = ["否決", "廃案"];

/** この行数までは大きい文字で、超えたら小さい文字で載せる */
export const BREAKING_NEWS_TITLE_REGULAR_MAX_LINES = 2;
export const BREAKING_NEWS_TITLE_MAX_LINES = 3;
export const BREAKING_NEWS_TITLE_MAX_WIDTH = 1290;
export const BREAKING_NEWS_PLACE_MAX_LENGTH = 30;

type BreakingNewsTitleLayout = {
  fontSize: number;
  lineHeight: number;
  top: number;
};

const REGULAR_TITLE_LAYOUT: BreakingNewsTitleLayout = {
  fontSize: 72,
  lineHeight: 102,
  top: 510,
};
// 行が多いときは文字を小さくし、少し上から始めて下の賛否の行にかからないようにする
const COMPACT_TITLE_LAYOUT: BreakingNewsTitleLayout = {
  fontSize: 58,
  lineHeight: 80,
  top: 494,
};

export function breakingNewsTitleLayout(
  lineCount: number
): BreakingNewsTitleLayout {
  return lineCount <= BREAKING_NEWS_TITLE_REGULAR_MAX_LINES
    ? REGULAR_TITLE_LAYOUT
    : COMPACT_TITLE_LAYOUT;
}

/** その行数のときに1行へ入る幅（フォントサイズ何文字分か） */
export function breakingNewsTitleMaxEm(lineCount: number): number {
  return (
    BREAKING_NEWS_TITLE_MAX_WIDTH / breakingNewsTitleLayout(lineCount).fontSize
  );
}

export type BreakingNewsStepState = "done" | "stopped" | "todo";

export interface BreakingNewsStep {
  label: string;
  state: BreakingNewsStepState;
}

/** 提出 → 先議院 → 後議院 → 成立 の4段 */
export function buildBreakingNewsStepLabels(
  originatingHouse: OriginatingHouse
): string[] {
  const receivingHouse = originatingHouse === "HR" ? "HC" : "HR";
  return [
    "提出",
    HOUSE_LABELS[originatingHouse],
    HOUSE_LABELS[receivingHouse],
    "成立",
  ];
}

/** 結果を選んだときの「どこまで進んだか」の初期値(0始まりの段番号) */
export function defaultReachedStep(result: BreakingNewsResult): number {
  return result === "成立" ? 3 : 1;
}

/** 成立は最後の段だけ、それ以外の結果は最後の段より手前だけを選べる */
export function isReachedStepAllowed(
  result: BreakingNewsResult,
  reachedStep: number,
  stepCount: number
): boolean {
  return (result === "成立") === (reachedStep === stepCount - 1);
}

export function buildBreakingNewsSteps(params: {
  originatingHouse: OriginatingHouse;
  result: BreakingNewsResult;
  reachedStep: number;
}): BreakingNewsStep[] {
  const stopped = STOPPED_RESULTS.includes(params.result);
  return buildBreakingNewsStepLabels(params.originatingHouse).map(
    (label, index) => {
      if (index < params.reachedStep) return { label, state: "done" };
      if (index === params.reachedStep) {
        return { label, state: stopped ? "stopped" : "done" };
      }
      return { label, state: "todo" };
    }
  );
}

export function isPositiveBreakingNewsResult(
  result: BreakingNewsResult
): boolean {
  return !STOPPED_RESULTS.includes(result);
}

const LINE_BREAK_AFTER = /[、。・ 　]/;

/**
 * 改行が無いタイトルを、画像の幅に収まる位置で折り返した初期値にする。
 * 行の後半に読点などがあれば、そこで折り返す。大きい文字で収まらなければ小さい文字で折り返す
 */
export function suggestBreakingNewsTitleLines(title: string): string {
  const trimmed = title.trim();
  if (trimmed.includes("\n")) return trimmed;
  const regular = wrapTitle(
    trimmed,
    breakingNewsTitleMaxEm(BREAKING_NEWS_TITLE_REGULAR_MAX_LINES)
  );
  if (regular.length <= BREAKING_NEWS_TITLE_REGULAR_MAX_LINES) {
    return regular.join("\n");
  }
  // 小さい文字の幅で折り返すと2行に収まって大きい文字の判定で弾かれたり、
  // 読点で切ったせいで4行になったりする。判定を通るまで、幅を狭めたり読点を使わずに折り返したりする
  const compactMaxEm = breakingNewsTitleMaxEm(BREAKING_NEWS_TITLE_MAX_LINES);
  for (let maxEm = compactMaxEm; maxEm > compactMaxEm / 2; maxEm -= 0.5) {
    for (const breakAtPunctuation of [true, false]) {
      const lines = wrapTitle(trimmed, maxEm, breakAtPunctuation).join("\n");
      if (validateBreakingNewsTitle(lines).ok) return lines;
    }
  }
  return wrapTitle(trimmed, compactMaxEm).join("\n");
}

function wrapTitle(
  title: string,
  maxEm: number,
  breakAtPunctuation = true
): string[] {
  const lines: string[] = [];
  let current: string[] = [];
  for (const char of title) {
    if (
      current.length > 0 &&
      estimateLineWidthInEm(current.join("") + char) > maxEm
    ) {
      const breakAt = breakAtPunctuation
        ? current.findLastIndex((c) => LINE_BREAK_AFTER.test(c))
        : -1;
      const cut = breakAt >= current.length / 2 ? breakAt + 1 : current.length;
      lines.push(current.slice(0, cut).join("").trim());
      current = current.slice(cut);
    }
    current.push(char);
  }
  if (current.length > 0) lines.push(current.join("").trim());
  return lines;
}

/** 画像に入れるチームみらいの賛否。色はみらい議会の賛否バッジに合わせる */
export type BreakingNewsStance = {
  label: string;
  tone: "for" | "against" | "other";
};

/** 公開中の賛否だけを画像に入れられる。未公開・公開予約中なら null */
export function toBreakingNewsStance(
  stance: Pick<MiraiStance, "type" | "is_published" | "publish_at"> | null,
  now: Date
): BreakingNewsStance | null {
  if (!stance || !isMiraiStancePublished(stance, now)) return null;
  const tone =
    stance.type === "for" || stance.type === "conditional_for"
      ? "for"
      : stance.type === "against" || stance.type === "conditional_against"
        ? "against"
        : "other";
  return { label: STANCE_TYPE_LABELS[stance.type], tone };
}

export type BreakingNewsImageInput = {
  result: BreakingNewsResult;
  steps: BreakingNewsStep[];
  /** 閣法か議員立法か。種類が未設定なら null（画像に出さない） */
  proposalTypeLabel: string | null;
  /** 場所（例: 衆議院 本会議）。空なら画像に出さない */
  place: string;
  titleLines: string[];
  stance: BreakingNewsStance | null;
};

export type BreakingNewsTitleValidation =
  | { ok: true; lines: string[] }
  | { ok: false; error: string };

/** 改行で区切ったタイトルが、行数・行の幅とも画像に収まるかを確かめる */
export function validateBreakingNewsTitle(
  title: string
): BreakingNewsTitleValidation {
  const lines = splitShareImageTitle(title);
  if (lines.length === 0) {
    return { ok: false, error: "タイトルを入力してください" };
  }
  if (lines.length > BREAKING_NEWS_TITLE_MAX_LINES) {
    return {
      ok: false,
      error: `タイトルは${BREAKING_NEWS_TITLE_MAX_LINES}行以内にしてください`,
    };
  }
  const maxEm = breakingNewsTitleMaxEm(lines.length);
  const overflowIndex = lines.findIndex(
    (line) => estimateLineWidthInEm(line) > maxEm
  );
  if (overflowIndex !== -1) {
    return {
      ok: false,
      error: `タイトルの${overflowIndex + 1}行目が長すぎて画像に収まりません。改行を入れてください`,
    };
  }
  return { ok: true, lines };
}

export type BreakingNewsImageValidation =
  | ({ ok: true } & BreakingNewsImageInput)
  | { ok: false; error: string };

export function parseBreakingNewsImageInput(params: {
  originatingHouse: OriginatingHouse;
  proposalType: BillProposalType | null;
  result: string | null;
  reachedStep: string | null;
  place: string | null;
  title: string | null;
  includeStance: boolean;
  publishedStance: BreakingNewsStance | null;
}): BreakingNewsImageValidation {
  const result = BREAKING_NEWS_RESULTS.find((r) => r === params.result);
  if (!result) return { ok: false, error: "結果を選んでください" };

  const labels = buildBreakingNewsStepLabels(params.originatingHouse);
  const reachedStep = params.reachedStep ? Number(params.reachedStep) : NaN;
  if (
    !Number.isInteger(reachedStep) ||
    reachedStep < 0 ||
    reachedStep >= labels.length
  ) {
    return { ok: false, error: "進み具合が不正です" };
  }
  if (!isReachedStepAllowed(result, reachedStep, labels.length)) {
    return { ok: false, error: "結果と進み具合の組み合わせが合っていません" };
  }

  const place = (params.place ?? "").trim();
  if ([...place].length > BREAKING_NEWS_PLACE_MAX_LENGTH) {
    return {
      ok: false,
      error: `場所は${BREAKING_NEWS_PLACE_MAX_LENGTH}文字以内にしてください`,
    };
  }

  if (params.includeStance && !params.publishedStance) {
    return {
      ok: false,
      error: "公開中の賛否が無いので、賛否は入れられません",
    };
  }

  const title = validateBreakingNewsTitle(params.title ?? "");
  if (!title.ok) return title;

  return {
    ok: true,
    result,
    steps: buildBreakingNewsSteps({
      originatingHouse: params.originatingHouse,
      result,
      reachedStep,
    }),
    proposalTypeLabel: params.proposalType
      ? BILL_PROPOSAL_TYPE_LABELS[params.proposalType]
      : null,
    place,
    titleLines: title.lines,
    stance: params.includeStance ? params.publishedStance : null,
  };
}

export function buildBreakingNewsImagePath(params: {
  billId: string;
  result: BreakingNewsResult;
  reachedStep: number;
  place: string;
  title: string;
  includeStance: boolean;
}): string {
  const search = new URLSearchParams({
    billId: params.billId,
    result: params.result,
    reachedStep: String(params.reachedStep),
    place: params.place,
    title: params.title,
    stance: params.includeStance ? "1" : "0",
  });
  return `/api/bill-breaking-news-image?${search.toString()}`;
}
