import "server-only";
import { env } from "@/lib/env";
import { routes } from "@/lib/routes";
import type { BillWithContent } from "../../../shared/types";
import {
  buildBillJsonLd,
  serializeJsonLd,
} from "../../../shared/utils/bill-seo";
import { resolveBillShareImageUrl } from "../../../shared/utils/bill-share-image";

interface BillJsonLdProps {
  bill: BillWithContent;
}

/** 議案詳細ページの構造化データ。正式名称を検索エンジンに明示する。 */
export function BillJsonLd({ bill }: BillJsonLdProps) {
  const jsonLd = buildBillJsonLd(bill, {
    url: new URL(routes.billDetail(bill.id), env.webUrl).toString(),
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
