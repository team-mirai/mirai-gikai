import type { MetadataRoute } from "next";
import type { DifficultyLevelEnum } from "@/features/bill-difficulty/shared/types";
import { billDetailPathFor } from "@/features/bill-difficulty/shared/utils/bill-detail-path";
import { routes } from "@/lib/routes";
import type { Bill } from "../types";

type SitemapBill = Pick<Bill, "id" | "updated_at">;

/**
 * サイトマップの項目。
 *
 * 議案詳細はやさしい版・詳しい版を別のページとして載せる。それぞれ、その版の
 * 説明がある議案だけを渡す（説明の無い版のページは検索に載せないため）。
 * URL は本番の公開URL（`baseUrl`）で組み立てる。デプロイごとの URL で
 * 組み立てると、検索エンジンが本番ドメインのページとして扱わない。
 */
export function buildSitemapEntries(
  baseUrl: string,
  billsByLevel: Record<DifficultyLevelEnum, SitemapBill[]>,
  now: Date
): MetadataRoute.Sitemap {
  const url = (path: string) => new URL(path, baseUrl).toString();

  const billEntries = (["normal", "hard"] as const).flatMap((level) =>
    billsByLevel[level].map((bill) => ({
      url: url(billDetailPathFor(bill.id, level)),
      lastModified: new Date(bill.updated_at),
      changeFrequency: "weekly" as const,
      priority: level === "normal" ? 0.8 : 0.7,
    }))
  );

  return [
    {
      url: url(routes.home()),
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: url(routes.billsList()),
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    ...billEntries,
  ];
}
