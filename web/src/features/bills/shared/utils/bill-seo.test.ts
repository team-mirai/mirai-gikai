import { describe, expect, it } from "vitest";
import {
  billSeoDescription,
  billSeoTitle,
  buildBillJsonLd,
  serializeJsonLd,
} from "./bill-seo";

const NAME =
  "国家社会機能継続性確保施策及び副首都の整備に係る施策の推進に関する法律案";
const TITLE = "大きな災害に備えて東京に代わる拠点をつくる法案";
const SUMMARY = "大きな災害で東京の中心機能が止まることに備える法案です。";

const content = (title: string, summary: string) =>
  ({ title, summary }) as never;

const baseBill = {
  name: NAME,
  bill_content: content(TITLE, SUMMARY),
  submitted_date: "2026-01-20",
  published_at: "2026-02-01T00:00:00Z",
  updated_at: "2026-03-01T00:00:00Z",
  tags: [{ label: "防災" }, { label: "地方" }],
};

const options = {
  url: "https://example.com/bills/1",
  imageUrl: "https://example.com/ogp.jpg",
};

describe("billSeoTitle", () => {
  it("わかりやすいタイトルと正式名称を併記する", () => {
    expect(billSeoTitle(baseBill)).toBe(`${TITLE}｜${NAME}`);
  });

  it("bill_content が無ければ正式名称だけにする", () => {
    expect(billSeoTitle({ name: NAME, bill_content: undefined })).toBe(NAME);
  });

  it("タイトルが空文字なら正式名称だけにする", () => {
    expect(
      billSeoTitle({ name: NAME, bill_content: content("", SUMMARY) })
    ).toBe(NAME);
  });
});

describe("billSeoDescription", () => {
  it("正式名称を要約の前に置く", () => {
    expect(billSeoDescription(baseBill)).toBe(`【${NAME}】${SUMMARY}`);
  });

  it("要約が無ければ既定の説明を使う", () => {
    expect(billSeoDescription({ name: NAME, bill_content: undefined })).toBe(
      `【${NAME}】議案の詳細情報`
    );
  });
});

describe("buildBillJsonLd", () => {
  it("記事の見出しにタイトル、対象の法案に正式名称を入れる", () => {
    const jsonLd = buildBillJsonLd(baseBill, options);

    expect(jsonLd).toMatchObject({
      "@type": "Article",
      headline: TITLE,
      alternativeHeadline: NAME,
      url: options.url,
      image: [options.imageUrl],
      datePublished: "2026-02-01T00:00:00Z",
      dateModified: "2026-03-01T00:00:00Z",
      keywords: `${NAME},防災,地方`,
      about: {
        "@type": "Legislation",
        name: NAME,
        legislationDate: "2026-01-20",
      },
    });
  });

  it("タイトルが無ければ見出しを正式名称にし、alternativeHeadline を出さない", () => {
    const jsonLd = buildBillJsonLd(
      { ...baseBill, bill_content: undefined },
      options
    );

    expect(jsonLd.headline).toBe(NAME);
    expect(jsonLd).not.toHaveProperty("alternativeHeadline");
  });

  it("日付が無い項目は出さない", () => {
    const jsonLd = buildBillJsonLd(
      { ...baseBill, submitted_date: null, published_at: null },
      options
    );

    expect(jsonLd).not.toHaveProperty("datePublished");
    expect(jsonLd.about).not.toHaveProperty("legislationDate");
  });
});

describe("serializeJsonLd", () => {
  it("< をエスケープして script タグを閉じられないようにする", () => {
    const serialized = serializeJsonLd({ name: "</script><script>x" });

    expect(serialized).not.toContain("</script>");
    expect(JSON.parse(serialized)).toEqual({ name: "</script><script>x" });
  });
});
