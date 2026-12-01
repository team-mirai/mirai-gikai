import { describe, expect, it } from "vitest";
import { buildSitemapEntries } from "./bill-sitemap";

const now = new Date("2026-12-01T00:00:00Z");
const bill = (id: string) => ({ id, updated_at: "2026-11-01T00:00:00Z" });

describe("buildSitemapEntries", () => {
  it("本番の公開URLで組み立てる", () => {
    const entries = buildSitemapEntries(
      "https://gikai.example.com",
      { normal: [], hard: [] },
      now
    );

    expect(entries.map((e) => e.url)).toEqual([
      "https://gikai.example.com/",
      "https://gikai.example.com/bills",
    ]);
  });

  it("やさしい版と詳しい版を別のページとして載せる", () => {
    const entries = buildSitemapEntries(
      "https://gikai.example.com",
      { normal: [bill("a"), bill("b")], hard: [bill("a")] },
      now
    );

    expect(entries.slice(2).map((e) => e.url)).toEqual([
      "https://gikai.example.com/bills/a",
      "https://gikai.example.com/bills/b",
      "https://gikai.example.com/bills/a/detailed",
    ]);
  });

  it("議案の更新日時を lastModified にする", () => {
    const [, , entry] = buildSitemapEntries(
      "https://gikai.example.com",
      { normal: [bill("a")], hard: [] },
      now
    );

    expect(entry.lastModified).toEqual(new Date("2026-11-01T00:00:00Z"));
  });
});
