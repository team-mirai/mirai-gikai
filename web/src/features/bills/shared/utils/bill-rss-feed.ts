import { routes } from "@/lib/routes";
import {
  type BillStatusEnum,
  type BillWithContent,
  getBillStatusLabel,
} from "../types";
import { getCardStatusLabel } from "./bill-status";

/** RSSフィードの配信パス。`app/feed.xml/route.ts` と対応する */
export const BILLS_FEED_PATH = "/feed.xml";

/** フィードに載せる議案の上限。RSSリーダーは新しい順に数十件あれば足りる */
export const BILLS_FEED_LIMIT = 50;

export const BILLS_FEED_TITLE = "みらい議会 新着議案";
const FEED_DESCRIPTION =
  "みらい議会で新しく公開された議案の解説と、議案の審議状況の変化をお届けします";

export type FeedBill = Pick<
  BillWithContent,
  | "id"
  | "name"
  | "status"
  | "originating_house"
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

/** 議案の審議状況の変化（`bill_status_changes` の1行） */
export type FeedBillStatusChange = {
  id: string;
  bill_id: string;
  from_status: BillStatusEnum | null;
  to_status: BillStatusEnum;
  changed_at: string;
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

/**
 * 審議状況の変化をフィードに載せるか。フィードに載る議案（`bills` に含まれる）で、
 * 公開した後に起きた変化だけを載せる。公開前の変化は、公開の項目に今の状況が出る。
 */
export function isFeedStatusChange(
  change: FeedBillStatusChange,
  bill: FeedBill | undefined
): bill is FeedBill {
  return (
    bill !== undefined && new Date(change.changed_at) > publishedDateOf(bill)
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

type FeedItem = {
  title: string;
  link: string;
  guid: { value: string; isPermaLink: boolean };
  pubDate: Date;
  description: string;
  categories: string[];
};

function titleOf(bill: FeedBill): string {
  return bill.bill_content?.title || bill.name;
}

function summaryOf(bill: FeedBill): string {
  return bill.bill_content?.summary || bill.name;
}

function categoriesOf(bill: FeedBill): string[] {
  return [
    getCardStatusLabel(bill.status),
    ...bill.tags.map((tag) => tag.label),
  ];
}

/** 議案を公開したことを知らせる項目 */
function publishedItem(bill: FeedBill, link: string): FeedItem {
  return {
    title: titleOf(bill),
    link,
    guid: { value: link, isPermaLink: true },
    pubDate: publishedDateOf(bill),
    description: summaryOf(bill),
    categories: categoriesOf(bill),
  };
}

/** 議案の審議状況が変わったことを知らせる項目 */
function statusChangeItem(
  bill: FeedBill,
  change: FeedBillStatusChange,
  link: string
): FeedItem {
  const label = getBillStatusLabel(change.to_status, bill.originating_house);
  return {
    title: `【${label}】${titleOf(bill)}`,
    link,
    // 同じ議案の公開・別の変化と区別して、変化ごとに新しい項目として届ける
    guid: { value: `${link}#status-change-${change.id}`, isPermaLink: false },
    pubDate: new Date(change.changed_at),
    description: `審議状況が「${label}」になりました。\n\n${summaryOf(bill)}`,
    categories: categoriesOf(bill),
  };
}

function renderItem(item: FeedItem): string {
  return [
    "<item>",
    element("title", item.title),
    element("link", item.link),
    `<guid isPermaLink="${item.guid.isPermaLink}">${escapeXml(item.guid.value)}</guid>`,
    element("pubDate", item.pubDate.toUTCString()),
    element("description", item.description),
    ...item.categories.map((category) => element("category", category)),
    "</item>",
  ].join("");
}

/**
 * 新着議案の RSS 2.0 フィード。
 *
 * 議案の公開と、公開中の議案の審議状況の変化を、それぞれ1項目として新しい順に
 * `BILLS_FEED_LIMIT` 件まで載せる。載せる変化は `isFeedStatusChange` で選ぶ。
 * リンクはやさしい版の議案詳細（詳しい版を選んでいる利用者はサイト側で振り分けられる）。
 * URL は本番の公開URL（`baseUrl`）で組み立てる。
 * 掲載中の議案のステータスや要約が変わった日時は追えないため、任意要素の
 * `lastBuildDate` は出さない。
 */
export function buildBillsRssFeed(
  baseUrl: string,
  bills: FeedBill[],
  statusChanges: FeedBillStatusChange[]
): string {
  const url = (path: string) => new URL(path, baseUrl).toString();
  const linkOf = (bill: FeedBill) => url(routes.billDetail(bill.id));
  const billsById = new Map(bills.map((bill) => [bill.id, bill]));

  const changeItems = statusChanges.flatMap((change) => {
    const bill = billsById.get(change.bill_id);
    return isFeedStatusChange(change, bill)
      ? [statusChangeItem(bill, change, linkOf(bill))]
      : [];
  });

  const items = [
    ...bills.map((bill) => publishedItem(bill, linkOf(bill))),
    ...changeItems,
  ]
    .sort((a, b) => b.pubDate.getTime() - a.pubDate.getTime())
    .slice(0, BILLS_FEED_LIMIT);

  const feedUrl = url(BILLS_FEED_PATH);

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "<channel>",
    element("title", BILLS_FEED_TITLE),
    element("link", url(routes.home())),
    element("description", FEED_DESCRIPTION),
    element("language", "ja"),
    `<atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml"/>`,
    ...items.map(renderItem),
    "</channel>",
    "</rss>",
  ].join("\n");
}
