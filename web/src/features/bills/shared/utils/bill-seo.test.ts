import { describe, expect, it } from "vitest";
import {
  billSeoDescription,
  billSeoTitle,
  buildBillDetailMetadata,
  buildBillJsonLd,
  serializeJsonLd,
} from "./bill-seo";

const NAME =
  "国家社会機能継続性確保施策及び副首都の整備に係る施策の推進に関する法律案";
const TITLE = "大きな災害に備えて東京に代わる拠点をつくる法案";
const SUMMARY = "大きな災害で東京の中心機能が止まることに備える法案です。";
const COMMON_NAME = "副首都法案";

const content = (title: string, summary: string) =>
  ({ title, summary }) as never;

const baseBill = {
  id: "bill-1",
  name: NAME,
  common_name: COMMON_NAME,
  bill_content: content(TITLE, SUMMARY),
  submitted_date: "2026-01-20",
  published_at: "2026-02-01T00:00:00Z",
  updated_at: "2026-03-01T00:00:00Z",
  tags: [{ label: "防災" }, { label: "地方" }],
};

const options = {
  url: "https://example.com/bills/bill-1",
  imageUrl: "https://example.com/ogp.jpg",
};

describe("billSeoTitle", () => {
  it("やさしい版はわかりやすいタイトルに通称を添える", () => {
    expect(billSeoTitle(baseBill, "normal")).toBe(`${TITLE}（${COMMON_NAME}）`);
  });

  it("詳しい版は正式名称に通称を添える", () => {
    expect(billSeoTitle(baseBill, "hard")).toBe(`${NAME}（${COMMON_NAME}）`);
  });

  it("通称が無ければ添えない", () => {
    const bill = { ...baseBill, common_name: null };
    expect(billSeoTitle(bill, "normal")).toBe(TITLE);
    expect(billSeoTitle(bill, "hard")).toBe(NAME);
  });

  it("見出しに通称が含まれていれば重ねて添えない", () => {
    const bill = {
      ...baseBill,
      bill_content: content("副首都法案とは", SUMMARY),
    };
    expect(billSeoTitle(bill, "normal")).toBe("副首都法案とは");
  });

  it("やさしい版でタイトルが無ければ正式名称にする", () => {
    const bill = { ...baseBill, common_name: null, bill_content: undefined };
    expect(billSeoTitle(bill, "normal")).toBe(NAME);
  });
});

describe("billSeoDescription", () => {
  it("その版の要約を使う", () => {
    expect(billSeoDescription(baseBill)).toBe(SUMMARY);
  });

  it("要約が無ければ既定の説明を使う", () => {
    expect(billSeoDescription({ ...baseBill, bill_content: undefined })).toBe(
      "議案の詳細情報"
    );
  });
});

describe("buildBillDetailMetadata", () => {
  it("canonical と og:url は版ごとに自分自身を指す", () => {
    const normal = buildBillDetailMetadata(baseBill, "normal", "/ogp.jpg");
    const hard = buildBillDetailMetadata(baseBill, "hard", "/ogp.jpg");

    expect(normal.alternates?.canonical).toBe("/bills/bill-1");
    expect(normal.openGraph?.url).toBe("/bills/bill-1");
    expect(hard.alternates?.canonical).toBe("/bills/bill-1/detailed");
    expect(hard.openGraph?.url).toBe("/bills/bill-1/detailed");
  });

  it("title・description を OGP と X カードにも使う", () => {
    const metadata = buildBillDetailMetadata(baseBill, "hard", "/ogp.jpg");

    expect(metadata.title).toBe(`${NAME}（${COMMON_NAME}）`);
    expect(metadata.description).toBe(SUMMARY);
    expect(metadata.openGraph?.title).toBe(metadata.title);
    expect(metadata.twitter?.title).toBe(metadata.title);
  });

  it("その版の説明が無ければ検索に載せない", () => {
    const metadata = buildBillDetailMetadata(
      { ...baseBill, bill_content: undefined },
      "hard",
      "/ogp.jpg"
    );

    expect(metadata.robots).toEqual({ index: false, follow: true });
  });

  it("説明があれば robots を指定しない（サイト全体の設定に従う）", () => {
    const metadata = buildBillDetailMetadata(baseBill, "normal", "/ogp.jpg");

    expect(metadata).not.toHaveProperty("robots");
  });
});

describe("buildBillJsonLd", () => {
  it("やさしい版は見出しにタイトル、別の見出しに正式名称を入れる", () => {
    const jsonLd = buildBillJsonLd(baseBill, "normal", options);

    expect(jsonLd).toMatchObject({
      "@type": "Article",
      headline: TITLE,
      alternativeHeadline: NAME,
      url: options.url,
      image: [options.imageUrl],
      datePublished: "2026-02-01T00:00:00Z",
      dateModified: "2026-03-01T00:00:00Z",
      keywords: `${NAME},${COMMON_NAME},防災,地方`,
      about: {
        "@type": "Legislation",
        name: NAME,
        alternateName: COMMON_NAME,
        legislationDate: "2026-01-20",
      },
    });
  });

  it("詳しい版は見出しに正式名称、別の見出しにその版のタイトルを入れる", () => {
    const jsonLd = buildBillJsonLd(baseBill, "hard", options);

    expect(jsonLd.headline).toBe(NAME);
    expect(jsonLd.alternativeHeadline).toBe(TITLE);
  });

  it("タイトルが無ければ alternativeHeadline を出さない", () => {
    const jsonLd = buildBillJsonLd(
      { ...baseBill, bill_content: undefined },
      "normal",
      options
    );

    expect(jsonLd.headline).toBe(NAME);
    expect(jsonLd).not.toHaveProperty("alternativeHeadline");
  });

  it("通称・日付が無い項目は出さない", () => {
    const jsonLd = buildBillJsonLd(
      {
        ...baseBill,
        common_name: null,
        submitted_date: null,
        published_at: null,
      },
      "normal",
      options
    );

    expect(jsonLd).not.toHaveProperty("datePublished");
    expect(jsonLd.about).not.toHaveProperty("alternateName");
    expect(jsonLd.about).not.toHaveProperty("legislationDate");
    expect(jsonLd.keywords).toBe(`${NAME},防災,地方`);
  });
});

describe("serializeJsonLd", () => {
  it("< をエスケープして script タグを閉じられないようにする", () => {
    const serialized = serializeJsonLd({ name: "</script><script>x" });

    expect(serialized).not.toContain("</script>");
    expect(JSON.parse(serialized)).toEqual({ name: "</script><script>x" });
  });
});
