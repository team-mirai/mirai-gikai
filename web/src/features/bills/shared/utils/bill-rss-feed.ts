import { routes } from "@/lib/routes";
import type { BillWithContent } from "../types";
import { getCardStatusLabel } from "./bill-status";

/** RSSフィードの配信パス。`app/feed.xml/route.ts` と対応する */
export const BILLS_FEED_PATH = "/feed.xml";

/** フィードに載せる議案の上限。RSSリーダーは新しい順に数十件あれば足りる */
export const BILLS_FEED_LIMIT = 50;

export const BILLS_FEED_TITLE = "みらい議会 新着議案";
const FEED_DESCRIPTION = "みらい議会で新しく公開された議案の解説をお届けします";

type FeedBill = Pick<
  BillWithContent,
  | "id"
  | "name"
  | "status"
  | "published_at"
  | "first_published_at"
  | "updated_at"
  | "tags"
> & {
  bill_content?: Pick<
    NonNullable<BillWithContent["bill_content"]>,
    "title" | "summary"
  >;
};

/**
 * 議案がサイトに初めて公開された日時。
 * 再公開で published_at が進んでも、既読の項目が新着として浮かないよう
 * first_published_at を優先する。
 */
function publishedDateOf(bill: FeedBill): Date {
  return new Date(
    bill.first_published_at ?? bill.published_at ?? bill.updated_at
  );
}

/** XML の本文・属性に入れられる形にする（XML 1.0 で使えない制御文字も除く） */
export function escapeXml(text: string): string {
  return text
    .replace(/[^\t\n\r -퟿-�\u{10000}-\u{10FFFF}]/gu, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function element(name: string, value: string): string {
  return `<${name}>${escapeXml(value)}</${name}>`;
}

function buildItem(bill: FeedBill, url: (path: string) => string): string {
  const link = url(routes.billDetail(bill.id));
  const title = bill.bill_content?.title || bill.name;
  const description = bill.bill_content?.summary || bill.name;
  const categories = [
    getCardStatusLabel(bill.status),
    ...bill.tags.map((tag) => tag.label),
  ];

  return [
    "<item>",
    element("title", title),
    element("link", link),
    `<guid isPermaLink="true">${escapeXml(link)}</guid>`,
    element("pubDate", publishedDateOf(bill).toUTCString()),
    element("description", description),
    ...categories.map((category) => element("category", category)),
    "</item>",
  ].join("");
}

/**
 * 新着議案の RSS 2.0 フィード。
 *
 * 公開された議案を、初めて公開された日時の新しい順に `BILLS_FEED_LIMIT` 件まで載せる。
 * リンクはやさしい版の議案詳細（詳しい版を選んでいる利用者はサイト側で振り分けられる）。
 * URL は本番の公開URL（`baseUrl`）で組み立てる。
 */
export function buildBillsRssFeed(
  baseUrl: string,
  bills: FeedBill[],
  now: Date
): string {
  const url = (path: string) => new URL(path, baseUrl).toString();

  const items = [...bills]
    .sort((a, b) => publishedDateOf(b).getTime() - publishedDateOf(a).getTime())
    .slice(0, BILLS_FEED_LIMIT);

  const lastBuildDate = items[0] ? publishedDateOf(items[0]) : now;
  const feedUrl = url(BILLS_FEED_PATH);

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "<channel>",
    element("title", BILLS_FEED_TITLE),
    element("link", url(routes.home())),
    element("description", FEED_DESCRIPTION),
    element("language", "ja"),
    element("lastBuildDate", lastBuildDate.toUTCString()),
    `<atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml"/>`,
    ...items.map((bill) => buildItem(bill, url)),
    "</channel>",
    "</rss>",
  ].join("\n");
}
