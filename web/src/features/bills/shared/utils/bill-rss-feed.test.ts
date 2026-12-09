import { describe, expect, it } from "vitest";
import {
  BILLS_FEED_LIMIT,
  buildBillsRssFeed,
  escapeXml,
  type FeedBillStatusChange,
  isFeedStatusChange,
} from "./bill-rss-feed";

const baseUrl = "https://gikai.example.com";

type FeedBillInput = Parameters<typeof buildBillsRssFeed>[1][number];

function bill(overrides: Partial<FeedBillInput> = {}): FeedBillInput {
  return {
    id: "bill-1",
    name: "正式名称の法律案",
    status: "introduced",
    originating_house: "HR",
    published_at: "2026-11-10T00:00:00Z",
    first_published_at: "2026-11-01T00:00:00Z",
    updated_at: "2026-11-20T00:00:00Z",
    tags: [],
    bill_content: { title: "わかりやすいタイトル", summary: "要約です" },
    ...overrides,
  };
}

function statusChange(
  overrides: Partial<FeedBillStatusChange> = {}
): FeedBillStatusChange {
  return {
    id: "change-1",
    bill_id: "bill-1",
    from_status: "introduced",
    to_status: "in_originating_house",
    changed_at: "2026-11-25T00:00:00Z",
    ...overrides,
  };
}

function itemsOf(xml: string): string[] {
  return xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
}

describe("buildBillsRssFeed", () => {
  it("チャンネル情報を本番の公開URLで組み立てる", () => {
    const xml = buildBillsRssFeed(baseUrl, [], []);

    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain("<link>https://gikai.example.com/</link>");
    expect(xml).toContain(
      '<atom:link href="https://gikai.example.com/feed.xml" rel="self" type="application/rss+xml"/>'
    );
    expect(xml).toContain("<language>ja</language>");
  });

  it("議案が無いときは項目なしのフィードを返す", () => {
    expect(itemsOf(buildBillsRssFeed(baseUrl, [], []))).toEqual([]);
  });

  it("内容の変更日時を追えないため lastBuildDate は出さない", () => {
    expect(buildBillsRssFeed(baseUrl, [bill({})], [])).not.toContain(
      "lastBuildDate"
    );
  });

  it("議案ごとにタイトル・リンク・要約・ステータス・タグを載せる", () => {
    const xml = buildBillsRssFeed(
      baseUrl,
      [bill({ tags: [{ id: "t1", label: "子育て" }] })],
      []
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
      []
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
      []
    );

    expect(xml).toContain("<pubDate>Tue, 10 Nov 2026 00:00:00 GMT</pubDate>");
    expect(xml).toContain("<pubDate>Fri, 20 Nov 2026 00:00:00 GMT</pubDate>");
  });

  it("初めて公開された日時の新しい順に並べる", () => {
    const xml = buildBillsRssFeed(
      baseUrl,
      [
        bill({ id: "old", first_published_at: "2026-10-01T00:00:00Z" }),
        bill({ id: "new", first_published_at: "2026-11-15T00:00:00Z" }),
        bill({ id: "mid", first_published_at: "2026-11-01T00:00:00Z" }),
      ],
      []
    );

    const links = itemsOf(xml).map(
      (item) => item.match(/<link>(.*?)<\/link>/)?.[1]
    );
    expect(links).toEqual([
      "https://gikai.example.com/bills/new",
      "https://gikai.example.com/bills/mid",
      "https://gikai.example.com/bills/old",
    ]);
  });

  it(`載せる議案は ${BILLS_FEED_LIMIT} 件まで`, () => {
    const bills = Array.from({ length: BILLS_FEED_LIMIT + 5 }, (_, i) =>
      bill({ id: `bill-${i}` })
    );

    expect(itemsOf(buildBillsRssFeed(baseUrl, bills, []))).toHaveLength(
      BILLS_FEED_LIMIT
    );
  });

  it("タイトルや要約の記号をエスケープする", () => {
    const xml = buildBillsRssFeed(
      baseUrl,
      [bill({ bill_content: { title: "A&B <改正>", summary: '"引用"' } })],
      []
    );

    expect(xml).toContain("<title>A&amp;B &lt;改正&gt;</title>");
    expect(xml).toContain("<description>&quot;引用&quot;</description>");
  });
});

describe("buildBillsRssFeed の審議状況の変化", () => {
  it("審議状況の変化を、公開とは別の項目として載せる", () => {
    const xml = buildBillsRssFeed(
      baseUrl,
      [bill({ status: "enacted" })],
      [statusChange({ to_status: "enacted" })]
    );

    expect(itemsOf(xml)).toEqual([
      "<item>" +
        "<title>【成立】わかりやすいタイトル</title>" +
        "<link>https://gikai.example.com/bills/bill-1</link>" +
        '<guid isPermaLink="false">https://gikai.example.com/bills/bill-1#status-change-change-1</guid>' +
        "<pubDate>Wed, 25 Nov 2026 00:00:00 GMT</pubDate>" +
        "<description>審議状況が「成立」になりました。\n\n要約です</description>" +
        "<category>法案成立</category>" +
        "</item>",
      "<item>" +
        "<title>わかりやすいタイトル</title>" +
        "<link>https://gikai.example.com/bills/bill-1</link>" +
        '<guid isPermaLink="true">https://gikai.example.com/bills/bill-1</guid>' +
        "<pubDate>Sun, 01 Nov 2026 00:00:00 GMT</pubDate>" +
        "<description>要約です</description>" +
        "<category>法案成立</category>" +
        "</item>",
    ]);
  });

  it("審議中の院は発議院から決める", () => {
    const xml = buildBillsRssFeed(
      baseUrl,
      [bill({ originating_house: "HC" })],
      [
        statusChange({ id: "c1", to_status: "in_originating_house" }),
        statusChange({
          id: "c2",
          to_status: "in_receiving_house",
          changed_at: "2026-11-26T00:00:00Z",
        }),
      ]
    );

    expect(xml).toContain(
      "<title>【参議院審議中】わかりやすいタイトル</title>"
    );
    expect(xml).toContain(
      "<title>【衆議院審議中】わかりやすいタイトル</title>"
    );
  });

  it("議案を公開する前に起きた変化は載せない", () => {
    const xml = buildBillsRssFeed(
      baseUrl,
      [bill({ first_published_at: "2026-11-01T00:00:00Z" })],
      [statusChange({ changed_at: "2026-10-31T00:00:00Z" })]
    );

    expect(xml).not.toContain("#status-change-");
  });

  it("フィードに載らない議案（非公開・説明なし）の変化は載せない", () => {
    const xml = buildBillsRssFeed(
      baseUrl,
      [bill()],
      [statusChange({ bill_id: "unknown-bill" })]
    );

    expect(itemsOf(xml)).toHaveLength(1);
  });

  it("公開と変化をあわせて新しい順に並べ、上限で切る", () => {
    const bills = Array.from({ length: BILLS_FEED_LIMIT }, (_, i) =>
      bill({ id: `bill-${i}`, first_published_at: "2026-11-01T00:00:00Z" })
    );
    const xml = buildBillsRssFeed(baseUrl, bills, [
      statusChange({ bill_id: "bill-3", changed_at: "2026-12-01T00:00:00Z" }),
    ]);

    const items = itemsOf(xml);
    expect(items).toHaveLength(BILLS_FEED_LIMIT);
    expect(items[0]).toContain("#status-change-change-1");
  });
});

describe("isFeedStatusChange", () => {
  it("フィードに載る議案で、公開した後の変化だけを載せる", () => {
    const published = bill({ first_published_at: "2026-11-01T00:00:00Z" });

    expect(
      isFeedStatusChange(
        statusChange({ changed_at: "2026-11-02T00:00:00Z" }),
        published
      )
    ).toBe(true);
    expect(
      isFeedStatusChange(
        statusChange({ changed_at: "2026-11-01T00:00:00Z" }),
        published
      )
    ).toBe(false);
    expect(isFeedStatusChange(statusChange(), undefined)).toBe(false);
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
