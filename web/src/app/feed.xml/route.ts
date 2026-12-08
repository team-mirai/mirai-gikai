import { getBills } from "@/features/bills/server/loaders/get-bills";
import { buildBillsRssFeed } from "@/features/bills/shared/utils/bill-rss-feed";
import { env } from "@/lib/env";

// ビルド時に固定せず、リクエストごとに組み立てる（議案の公開を反映するため。
// 議案の取得はキャッシュされる）
export const dynamic = "force-dynamic";

/** 新着議案の RSS フィード。やさしい版の説明がある公開議案を載せる */
export async function GET() {
  const bills = await getBills("normal");
  const xml = buildBillsRssFeed(env.webUrl, bills, new Date());

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=600",
    },
  });
}
