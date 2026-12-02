import { routes } from "@/lib/routes";
import type { DifficultyLevelEnum } from "../types";
import { isDifficultyLevel } from "./is-difficulty-level";

/**
 * 議案詳細の版（やさしい版・詳しい版）と URL の対応。
 *
 * やさしい版は `/bills/[id]`、詳しい版は `/bills/[id]/detailed`。版ごとに
 * URL を分け、検索エンジンにも両方を別のページとして載せる。
 */

const BILL_DETAIL_PATH = /^\/bills\/([^/]+)(\/detailed)?$/;

export type BillDetailPage = {
  billId: string;
  level: DifficultyLevelEnum;
};

/** パスが議案詳細ページ（どちらかの版）なら、議案IDと版を返す */
export function parseBillDetailPath(pathname: string): BillDetailPage | null {
  const match = pathname.match(BILL_DETAIL_PATH);
  if (!match) return null;
  return { billId: match[1], level: match[2] ? "hard" : "normal" };
}

/** 版に対応する議案詳細ページのパス */
export function billDetailPathFor(
  billId: string,
  level: DifficultyLevelEnum
): string {
  return level === "hard"
    ? routes.billDetailDetailed(billId)
    : routes.billDetail(billId);
}

export type BillDetailRedirect = {
  pathname: string;
  /** true は恒久的な移転（308）。false は利用者の設定による一時的な振り分け（307） */
  permanent: boolean;
};

/**
 * 議案詳細ページへのリクエストを、別の版の URL へ振り分けるか決める。
 *
 * - `?difficulty=` 付き（以前のシェアURL）は、その版の URL へ恒久的に移す
 * - やさしい版の URL に、詳しい版を選んでいる利用者が来たら詳しい版へ送る
 *   （一覧などのリンクはやさしい版を指すため）。Cookie を持たない
 *   検索エンジンは振り分けられない
 */
export function resolveBillDetailRedirect({
  pathname,
  difficultyParam,
  preferredLevel,
}: {
  pathname: string;
  difficultyParam: string | null;
  preferredLevel: string | undefined;
}): BillDetailRedirect | null {
  const page = parseBillDetailPath(pathname);
  if (!page) return null;

  if (isDifficultyLevel(difficultyParam)) {
    return {
      pathname: billDetailPathFor(page.billId, difficultyParam),
      permanent: true,
    };
  }

  if (page.level === "normal" && preferredLevel === "hard") {
    return {
      pathname: billDetailPathFor(page.billId, "hard"),
      permanent: false,
    };
  }

  return null;
}
