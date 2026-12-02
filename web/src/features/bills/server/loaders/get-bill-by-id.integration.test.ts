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

const { getBillById } = await import("./get-bill-by-id");

describe("getBillById 統合テスト（版の指定）", () => {
  let billIds: string[] = [];

  afterEach(async () => {
    for (const id of billIds) await cleanupTestBill(id);
    billIds = [];
  });

  it("版を渡すと、利用者の設定によらずその版の説明を返す", async () => {
    const bill = await createTestBill({ publish_status: "published" });
    billIds.push(bill.id);
    await createTestBillContent(bill.id, {
      difficulty_level: "normal",
      title: "やさしい版のタイトル",
    });
    await createTestBillContent(bill.id, {
      difficulty_level: "hard",
      title: "詳しい版のタイトル",
    });

    const hard = await getBillById(bill.id, "hard");
    const normal = await getBillById(bill.id, "normal");

    expect(hard?.bill_content?.title).toBe("詳しい版のタイトル");
    expect(normal?.bill_content?.title).toBe("やさしい版のタイトル");
  });
});
