import { afterEach, describe, expect, it } from "vitest";
import {
  adminClient,
  cleanupTestBill,
  createTestBill,
  getAnonClient,
} from "../utils";

function question(text: string, qaNumber: number) {
  return {
    question: text,
    answer_summary: "答弁のまとめ",
    normal_heading_texts: [],
    hard_heading_texts: [],
    exchanges: [
      {
        house: "HR",
        meeting_name: "内閣委員会",
        meeting_date: "2026-11-20",
        source_url: `https://example.com/meetings/1/#qa_${qaNumber}`,
        questioner_name: "議員",
        question_summary: "質問の要約",
        question_text: "質問の原文",
        answerer_name: "答弁者",
        answer_summary: "答弁の要約",
        answer_text: "答弁の原文",
      },
    ],
  };
}

async function fetchPublished(billId: string) {
  const { data, error } = await adminClient
    .from("bill_diet_questions")
    .select("is_published")
    .eq("bill_id", billId)
    .order("display_order");
  if (error) throw new Error(`取得失敗: ${error.message}`);
  return data.map((r) => r.is_published);
}

async function unpublish(billId: string) {
  return adminClient.rpc("unpublish_bill_diet_questions", {
    p_bill_id: billId,
  });
}

describe("unpublish_bill_diet_questions", () => {
  const billIds: string[] = [];

  async function createBillId() {
    const bill = await createTestBill();
    billIds.push(bill.id);
    return bill.id;
  }

  afterEach(async () => {
    for (const id of billIds.splice(0)) await cleanupTestBill(id);
  });

  it("公開中の問題をすべて非公開にし、その数を返す", async () => {
    const billId = await createBillId();
    await adminClient.rpc("upsert_bill_diet_questions", {
      p_bill_id: billId,
      p_questions: [question("問題A", 1), question("問題B", 2)] as never,
    });

    const { data, error } = await unpublish(billId);
    expect(error).toBeNull();
    expect(data).toBe(2);
    expect(await fetchPublished(billId)).toEqual([false, false]);

    expect((await unpublish(billId)).data).toBe(0);
  });

  it("publishable key からは呼べない", async () => {
    const billId = await createBillId();
    const { error } = await getAnonClient().rpc(
      "unpublish_bill_diet_questions",
      { p_bill_id: billId }
    );
    // 42501: insufficient_privilege
    expect(error?.code).toBe("42501");
  });
});
