import { describe, expect, it } from "vitest";
import {
  BILLS_FEED_LIMIT,
  buildBillsRssFeed,
  escapeXml,
} from "./bill-rss-feed";

const baseUrl = "https://gikai.example.com";
const now = new Date("2026-12-01T00:00:00Z");

type FeedBillInput = Parameters<typeof buildBillsRssFeed>[1][number];

function bill(overrides: Partial<FeedBillInput> = {}): FeedBillInput {
  return {
    id: "bill-1",
    name: "正式名称の法律案",
    status: "introduced",
    published_at: "2026-11-10T00:00:00Z",
    first_published_at: "2026-11-01T00:00:00Z",
    updated_at: "2026-11-20T00:00:00Z",
    tags: [],
    bill_content: { title: "わかりやすいタイトル", summary: "要約です" },
    ...overrides,
  };
}

function itemsOf(xml: string): string[] {
  return xml.match(/<item>.*?<\/item>/g) ?? [];
}

describe("buildBillsRssFeed", () => {
  it("チャンネル情報を本番の公開URLで組み立てる", () => {
    const xml = buildBillsRssFeed(baseUrl, [], now);

    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain("<link>https://gikai.example.com/</link>");
    expect(xml).toContain(
      '<atom:link href="https://gikai.example.com/feed.xml" rel="self" type="application/rss+xml"/>'
    );
    expect(xml).toContain("<language>ja</language>");
  });

  it("議案が無いときは現在時刻を lastBuildDate にする", () => {
    const xml = buildBillsRssFeed(baseUrl, [], now);

    expect(xml).toContain(
      `<lastBuildDate>${now.toUTCString()}</lastBuildDate>`
    );
    expect(itemsOf(xml)).toEqual([]);
  });

  it("議案ごとにタイトル・リンク・要約・ステータス・タグを載せる", () => {
    const xml = buildBillsRssFeed(
      baseUrl,
      [bill({ tags: [{ id: "t1", label: "子育て" }] })],
      now
    );

    expect(itemsOf(xml)).toEqual([
      "<item>" +
        "<title>わかりやすいタイトル</title>" +
        "<link>https://gikai.example.com/bills/bill-1</link>" +
        '<guid isPermaLink="true">https://gikai.example.com/bills/bill-1</guid>' +
        "<pubDate>Sun, 01 Nov 2026 00:00:00 GMT</pubDate>" +
        "<description>要約です</description>" +
        "<category>国会審議中</category>" +
        "<category>子育て</category>" +
        "</item>",
    ]);
  });

  it("説明が無いときは正式名称をタイトルと要約に使う", () => {
    const xml = buildBillsRssFeed(
      baseUrl,
      [bill({ bill_content: undefined })],
      now
    );

    expect(xml).toContain("<title>正式名称の法律案</title>");
    expect(xml).toContain("<description>正式名称の法律案</description>");
  });

  it("初めて公開された日時を pubDate にし、無ければ公開日時・更新日時の順に使う", () => {
    const xml = buildBillsRssFeed(
      baseUrl,
      [
        bill({ id: "a", first_published_at: null }),
        bill({ id: "b", first_published_at: null, published_at: null }),
      ],
      now
    );

    expect(xml).toContain("<pubDate>Tue, 10 Nov 2026 00:00:00 GMT</pubDate>");
    expect(xml).toContain("<pubDate>Fri, 20 Nov 2026 00:00:00 GMT</pubDate>");
  });

  it("初めて公開された日時の新しい順に並べ、最新の日時を lastBuildDate にする", () => {
    const xml = buildBillsRssFeed(
      baseUrl,
      [
        bill({ id: "old", first_published_at: "2026-10-01T00:00:00Z" }),
        bill({ id: "new", first_published_at: "2026-11-15T00:00:00Z" }),
        bill({ id: "mid", first_published_at: "2026-11-01T00:00:00Z" }),
      ],
      now
    );

    const links = itemsOf(xml).map(
      (item) => item.match(/<link>(.*?)<\/link>/)?.[1]
    );
    expect(links).toEqual([
      "https://gikai.example.com/bills/new",
      "https://gikai.example.com/bills/mid",
      "https://gikai.example.com/bills/old",
    ]);
    expect(xml).toContain(
      "<lastBuildDate>Sun, 15 Nov 2026 00:00:00 GMT</lastBuildDate>"
    );
  });

  it(`載せる議案は ${BILLS_FEED_LIMIT} 件まで`, () => {
    const bills = Array.from({ length: BILLS_FEED_LIMIT + 5 }, (_, i) =>
      bill({ id: `bill-${i}` })
    );

    expect(itemsOf(buildBillsRssFeed(baseUrl, bills, now))).toHaveLength(
      BILLS_FEED_LIMIT
    );
  });

  it("タイトルや要約の記号をエスケープする", () => {
    const xml = buildBillsRssFeed(
      baseUrl,
      [bill({ bill_content: { title: "A&B <改正>", summary: '"引用"' } })],
      now
    );

    expect(xml).toContain("<title>A&amp;B &lt;改正&gt;</title>");
    expect(xml).toContain("<description>&quot;引用&quot;</description>");
  });
});

describe("escapeXml", () => {
  it("XML の特殊文字を実体参照にする", () => {
    expect(escapeXml(`&<>"'`)).toBe("&amp;&lt;&gt;&quot;&apos;");
  });

  it("XML 1.0 で使えない制御文字を取り除き、改行・タブは残す", () => {
    expect(escapeXml("a\u0000b\u000Bc\td\ne")).toBe("abc\td\ne");
  });

  it("絵文字などのサロゲートペアは残す", () => {
    expect(escapeXml("議案😀")).toBe("議案😀");
  });
});
