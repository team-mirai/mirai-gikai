"use client";

import type { Route } from "next";
import Link from "next/link";
import type { MouseEvent, ReactNode } from "react";
import { setDifficultyLevel } from "../../server/actions/set-difficulty-level";
import type { DifficultyLevelEnum } from "../../shared/types";
import { billDetailPathFor } from "../../shared/utils/bill-detail-path";

interface BillVersionLinkProps {
  billId: string;
  /** リンク先の版 */
  level: DifficultyLevelEnum;
  className?: string;
  children: ReactNode;
}

/**
 * 議案詳細のもう一方の版へのリンク。
 *
 * 押したら説明の詳しさの設定もその版に合わせる（ヘッダーのスイッチと同じ）。
 * 設定を変えずに移ると、詳しい版を選んでいる人がやさしい版へ移れない
 * （やさしい版の URL から詳しい版へ送り返される）。
 * href はそのまま残すので、検索エンジンや JavaScript が無い環境でも辿れる。
 */
export function BillVersionLink({
  billId,
  level,
  className,
  children,
}: BillVersionLinkProps) {
  const href = billDetailPathFor(billId, level);

  const handleClick = async (event: MouseEvent<HTMLAnchorElement>) => {
    // 新しいタブで開くなどの操作はブラウザに任せる
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    try {
      await setDifficultyLevel(level);
    } finally {
      window.location.assign(href);
    }
  };

  return (
    <Link
      href={href as Route}
      prefetch={false}
      onClick={handleClick}
      className={className}
    >
      {children}
    </Link>
  );
}
