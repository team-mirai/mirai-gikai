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

const { BillDetailPage, generateBillDetailMetadata } = await import(
  "./bill-detail-page"
);

describe("議案詳細ページ 統合テスト", () => {
  let billIds: string[] = [];

  afterEach(async () => {
    for (const id of billIds) await cleanupTestBill(id);
    billIds = [];
  });

  it("版ごとに別のページとして canonical を分ける", async () => {
    const bill = await createTestBill({ publish_status: "published" });
    billIds.push(bill.id);
    await createTestBillContent(bill.id, { difficulty_level: "normal" });
    await createTestBillContent(bill.id, { difficulty_level: "hard" });

    const normal = await generateBillDetailMetadata(bill.id, "normal");
    const hard = await generateBillDetailMetadata(bill.id, "hard");

    expect(normal.alternates?.canonical).toBe(`/bills/${bill.id}`);
    expect(hard.alternates?.canonical).toBe(`/bills/${bill.id}/detailed`);
  });

  it("公開されていない議案は「見つかりません」を返し、ページは 404 にする", async () => {
    const bill = await createTestBill({ publish_status: "draft" });
    billIds.push(bill.id);

    const metadata = await generateBillDetailMetadata(bill.id, "normal");

    expect(metadata.title).toBe("議案が見つかりません");
    await expect(
      BillDetailPage({ billId: bill.id, level: "normal" })
    ).rejects.toMatchObject({ digest: expect.stringContaining("404") });
  });
});
