import {
  cleanupTestBill,
  createTestBill,
  createTestBillContent,
} from "@test-utils/utils";
import { afterEach, describe, expect, it, vi } from "vitest";

// unstable_cache はモジュール初期化時に評価されるため、
// テストファイル内で vi.mock → 動的インポートの順序を保証する。
vi.mock("next/cache", () => ({
  unstable_cache: (fn: (...args: never[]) => unknown) => fn,
}));

const { getBills } = await import("./get-bills");

describe("getBills 統合テスト（版の指定）", () => {
  let billIds: string[] = [];

  afterEach(async () => {
    for (const id of billIds) await cleanupTestBill(id);
    billIds = [];
  });

  it("その版の説明が用意された公開議案だけを返す", async () => {
    const bill = await createTestBill({ publish_status: "published" });
    billIds.push(bill.id);
    await createTestBillContent(bill.id, {
      difficulty_level: "normal",
      title: "やさしい版だけの議案",
    });

    const normalIds = (await getBills("normal")).map((b) => b.id);
    const hardIds = (await getBills("hard")).map((b) => b.id);

    expect(normalIds).toContain(bill.id);
    expect(hardIds).not.toContain(bill.id);
  });
});
