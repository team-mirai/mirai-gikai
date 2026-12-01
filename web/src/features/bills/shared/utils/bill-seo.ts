import type { BillWithContent } from "../types";

type BillSeoSource = Pick<BillWithContent, "name" | "bill_content">;

const FALLBACK_DESCRIPTION = "議案の詳細情報";

/**
 * 議案詳細ページの `<title>`。
 *
 * 画面の見出し（h1）はわかりやすいタイトル、検索で打たれやすいのは正式名称。
 * どちらで検索されても当たるよう両方を併記する。title と h1 がずれていると
 * 検索エンジンが title を h1 に書き換え、正式名称が結果から消えやすい。
 */
export function billSeoTitle(bill: BillSeoSource): string {
  const title = bill.bill_content?.title;
  return title ? `${title}｜${bill.name}` : bill.name;
}

/**
 * 議案詳細ページの meta description。
 *
 * 要約（わかりやすい説明）の前に正式名称を置き、スニペットに正式名称が
 * 載るようにする。
 */
export function billSeoDescription(bill: BillSeoSource): string {
  const summary = bill.bill_content?.summary || FALLBACK_DESCRIPTION;
  return `【${bill.name}】${summary}`;
}

type BillJsonLdSource = BillSeoSource &
  Pick<BillWithContent, "submitted_date" | "updated_at" | "published_at"> & {
    tags?: { label: string }[];
  };

/**
 * 議案詳細ページの構造化データ（schema.org の Article + Legislation）。
 *
 * 記事（わかりやすい解説）が扱う対象として、正式名称を持つ法案（Legislation）を
 * `about` に入れる。
 */
export function buildBillJsonLd(
  bill: BillJsonLdSource,
  options: { url: string; imageUrl: string }
): Record<string, unknown> {
  const title = bill.bill_content?.title;
  const keywords = [bill.name, ...(bill.tags?.map((tag) => tag.label) ?? [])];

  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: title || bill.name,
    ...(title ? { alternativeHeadline: bill.name } : {}),
    description: billSeoDescription(bill),
    url: options.url,
    mainEntityOfPage: options.url,
    image: [options.imageUrl],
    ...(bill.published_at ? { datePublished: bill.published_at } : {}),
    dateModified: bill.updated_at,
    keywords: keywords.join(","),
    inLanguage: "ja",
    publisher: {
      "@type": "Organization",
      name: "みらい議会",
    },
    about: {
      "@type": "Legislation",
      name: bill.name,
      legislationJurisdiction: "JP",
      ...(bill.submitted_date ? { legislationDate: bill.submitted_date } : {}),
    },
  };
}

/**
 * JSON-LD を `<script>` に埋めるための文字列化。
 *
 * 値に `</script>` が含まれてもスクリプトを抜け出せないよう `<` を
 * エスケープする（JSON としては同じ値になる）。
 */
export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
