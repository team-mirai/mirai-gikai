import type { Metadata } from "next";
import type { DifficultyLevelEnum } from "@/features/bill-difficulty/shared/types";
import { billDetailPathFor } from "@/features/bill-difficulty/shared/utils/bill-detail-path";
import type { BillWithContent } from "../types";

/**
 * 議案詳細ページの検索エンジン向け情報（title・description・構造化データ）。
 *
 * やさしい版と詳しい版は URL が分かれていて、狙う検索が違う。
 * - やさしい版: 一般の人がテーマや通称で探す。title はわかりやすいタイトル
 * - 詳しい版: 記者・関係者などが正式名称で探す。title は正式名称
 * どちらの版も通称があれば title に添える。
 */

type BillSeoSource = Pick<BillWithContent, "name" | "common_name"> & {
  bill_content?: Pick<
    NonNullable<BillWithContent["bill_content"]>,
    "title" | "summary"
  >;
};

const FALLBACK_DESCRIPTION = "議案の詳細情報";

/** 版ごとの見出し。やさしい版はわかりやすいタイトル、詳しい版は正式名称 */
function headlineFor(bill: BillSeoSource, level: DifficultyLevelEnum): string {
  if (level === "hard") return bill.name;
  return bill.bill_content?.title || bill.name;
}

/** 議案詳細ページの `<title>`。通称があれば「（通称）」を添える */
export function billSeoTitle(
  bill: BillSeoSource,
  level: DifficultyLevelEnum
): string {
  const headline = headlineFor(bill, level);
  const commonName = bill.common_name?.trim();
  if (!commonName || headline.includes(commonName)) return headline;
  return `${headline}（${commonName}）`;
}

/** 議案詳細ページの meta description。その版の要約を使う */
export function billSeoDescription(bill: BillSeoSource): string {
  return bill.bill_content?.summary || FALLBACK_DESCRIPTION;
}

type BillDetailSeoSource = BillSeoSource &
  Pick<
    BillWithContent,
    "id" | "submitted_date" | "updated_at" | "published_at"
  > & {
    tags?: { label: string }[];
  };

/**
 * 議案詳細ページの Metadata。
 *
 * canonical は版ごとに自分自身を指す。もう一方の版に向けると、その版が
 * 検索結果に出なくなる。その版の説明が無いページは中身が空なので
 * 検索に載せない。
 */
export function buildBillDetailMetadata(
  bill: BillDetailSeoSource,
  level: DifficultyLevelEnum,
  shareImageUrl: string
): Metadata {
  const title = billSeoTitle(bill, level);
  const description = billSeoDescription(bill);
  const path = billDetailPathFor(bill.id, level);

  return {
    title,
    description,
    alternates: {
      canonical: path,
    },
    ...(bill.bill_content ? {} : { robots: { index: false, follow: true } }),
    openGraph: {
      title,
      description,
      url: path,
      type: "article",
      publishedTime: bill.submitted_date ?? undefined,
      modifiedTime: bill.updated_at,
      images: [
        {
          url: shareImageUrl,
          alt: `${bill.name} のOGPイメージ`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [shareImageUrl],
    },
  };
}

/**
 * 議案詳細ページの構造化データ（schema.org の Article + Legislation）。
 *
 * 記事（その版の解説）が扱う対象として、正式名称・通称を持つ法案
 * （Legislation）を `about` に入れる。
 */
export function buildBillJsonLd(
  bill: BillDetailSeoSource,
  level: DifficultyLevelEnum,
  options: { url: string; imageUrl: string }
): Record<string, unknown> {
  const headline = headlineFor(bill, level);
  // 見出しに使わなかったほうの名前（やさしい版なら正式名称、詳しい版ならわかりやすいタイトル）
  const otherName = level === "hard" ? bill.bill_content?.title : bill.name;
  const commonName = bill.common_name?.trim();
  const keywords = [
    bill.name,
    ...(commonName ? [commonName] : []),
    ...(bill.tags?.map((tag) => tag.label) ?? []),
  ];

  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline,
    ...(otherName && otherName !== headline
      ? { alternativeHeadline: otherName }
      : {}),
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
      ...(commonName ? { alternateName: commonName } : {}),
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
