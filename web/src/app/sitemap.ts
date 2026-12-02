import type { MetadataRoute } from "next";
import { getBills } from "@/features/bills/server/loaders/get-bills";
import { buildSitemapEntries } from "@/features/bills/shared/utils/bill-sitemap";
import { env } from "@/lib/env";

// ビルド時に固定せず、リクエストごとに組み立てる（議案の公開を反映するため。
// 議案の取得はキャッシュされる）
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [normal, hard] = await Promise.all([
    getBills("normal"),
    getBills("hard"),
  ]);

  return buildSitemapEntries(env.webUrl, { normal, hard }, new Date());
}
