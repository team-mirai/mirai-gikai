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

async function fetchQuestions(billId: string) {
  const { data, error } = await adminClient
    .from("bill_diet_questions")
    .select("id, question, is_published, updated_at")
    .eq("bill_id", billId)
    .order("display_order");
  if (error) throw new Error(`取得失敗: ${error.message}`);
  return data;
}

function latestUpdatedAt(rows: { updated_at: string }[]) {
  return rows
    .map((r) => r.updated_at)
    .sort()
    .at(-1) as string;
}

async function publish(billId: string, expectedUpdatedAt: string) {
  return adminClient.rpc("publish_bill_diet_questions", {
    p_bill_id: billId,
    p_expected_updated_at: expectedUpdatedAt,
  });
}

describe("publish_bill_diet_questions", () => {
  const billIds: string[] = [];

  async function createBillWithQuestions() {
    const bill = await createTestBill();
    billIds.push(bill.id);
    const { error } = await adminClient.rpc("upsert_bill_diet_questions", {
      p_bill_id: bill.id,
      p_questions: [question("問題A", 1), question("問題B", 2)] as never,
    });
    if (error) throw new Error(`投入失敗: ${error.message}`);
    return bill.id;
  }

  afterEach(async () => {
    for (const id of billIds.splice(0)) await cleanupTestBill(id);
  });

  it("公開と非公開が混ざっていても、最新の更新日時が一致すれば非公開の問題をすべて公開する", async () => {
    const billId = await createBillWithQuestions();
    const [a] = await fetchQuestions(billId);
    // 問題Aだけを非公開にしたあと、公開中の問題Bを非公開にする。更新日時が問題ごとにずれる
    await adminClient
      .from("bill_diet_questions")
      .update({ is_published: false })
      .eq("id", a.id);
    await adminClient.rpc("unpublish_bill_diet_questions", {
      p_bill_id: billId,
    });
    const hidden = await fetchQuestions(billId);
    expect(new Set(hidden.map((r) => r.updated_at)).size).toBe(2);

    const { data, error } = await publish(billId, latestUpdatedAt(hidden));
    expect(error).toBeNull();
    expect(data).toBe(2);
    expect((await fetchQuestions(billId)).map((r) => r.is_published)).toEqual([
      true,
      true,
    ]);
  });

  it("確認した後に書き換えがあれば公開せず 0 を返す", async () => {
    const billId = await createBillWithQuestions();
    await adminClient.rpc("unpublish_bill_diet_questions", {
      p_bill_id: billId,
    });
    const before = await fetchQuestions(billId);
    await adminClient
      .from("bill_diet_questions")
      .update({ question: "問題A（更新）" })
      .eq("id", before[0].id);

    const { data, error } = await publish(billId, latestUpdatedAt(before));
    expect(error).toBeNull();
    expect(data).toBe(0);
    expect((await fetchQuestions(billId)).map((r) => r.is_published)).toEqual([
      false,
      false,
    ]);
  });

  it("publishable key からは呼べない", async () => {
    const billId = await createBillWithQuestions();
    const { error } = await getAnonClient().rpc("publish_bill_diet_questions", {
      p_bill_id: billId,
      p_expected_updated_at: new Date().toISOString(),
    });
    // 42501: insufficient_privilege
    expect(error?.code).toBe("42501");
  });
});
