import "server-only";
import type { DifficultyLevelEnum } from "@/features/bill-difficulty/shared/types";
import { billDetailPathFor } from "@/features/bill-difficulty/shared/utils/bill-detail-path";
import { env } from "@/lib/env";
import type { BillWithContent } from "../../../shared/types";
import {
  buildBillJsonLd,
  serializeJsonLd,
} from "../../../shared/utils/bill-seo";
import { resolveBillShareImageUrl } from "../../../shared/utils/bill-share-image";

interface BillJsonLdProps {
  bill: BillWithContent;
  level: DifficultyLevelEnum;
}

/** 議案詳細ページの構造化データ。正式名称・通称を検索エンジンに明示する。 */
export function BillJsonLd({ bill, level }: BillJsonLdProps) {
  const jsonLd = buildBillJsonLd(bill, level, {
    url: new URL(billDetailPathFor(bill.id, level), env.webUrl).toString(),
    imageUrl: resolveBillShareImageUrl(bill, env.webUrl),
  });

  return (
    <script
      type="application/ld+json"
      // JSON-LD は script の中身として埋める必要がある（< はエスケープ済み）
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
    />
  );
}
