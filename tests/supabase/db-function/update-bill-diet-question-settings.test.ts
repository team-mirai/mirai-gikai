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
    normal_heading_texts: ["元の見出し"],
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
    .select(
      "id, question, normal_heading_texts, hard_heading_texts, is_published, updated_at"
    )
    .eq("bill_id", billId)
    .order("display_order");
  if (error) throw new Error(`取得失敗: ${error.message}`);
  return data;
}

function settings(
  billId: string,
  questionId: string,
  expectedUpdatedAt: string
) {
  return {
    p_bill_id: billId,
    p_question_id: questionId,
    p_normal_heading_texts: ["新しい見出し"],
    p_hard_heading_texts: ["くわしい見出し"],
    p_is_published: false,
    p_expected_updated_at: expectedUpdatedAt,
  };
}

describe("update_bill_diet_question_settings", () => {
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

  it("更新日時が一致すれば、その問題の見出しの文言と公開状態だけを書き換えて true を返す", async () => {
    const billId = await createBillWithQuestions();
    const [a, b] = await fetchQuestions(billId);

    const { data, error } = await adminClient.rpc(
      "update_bill_diet_question_settings",
      settings(billId, a.id, a.updated_at)
    );

    expect(error).toBeNull();
    expect(data).toBe(true);
    const [afterA, afterB] = await fetchQuestions(billId);
    expect(afterA).toMatchObject({
      question: "問題A",
      normal_heading_texts: ["新しい見出し"],
      hard_heading_texts: ["くわしい見出し"],
      is_published: false,
    });
    expect(afterA.updated_at > a.updated_at).toBe(true);
    expect(afterB).toEqual(b);
  });

  it("確認した後に書き換えがあれば何もせず false を返す", async () => {
    const billId = await createBillWithQuestions();
    const [before] = await fetchQuestions(billId);
    await adminClient
      .from("bill_diet_questions")
      .update({ question: "問題A（更新）" })
      .eq("id", before.id);

    const { data, error } = await adminClient.rpc(
      "update_bill_diet_question_settings",
      settings(billId, before.id, before.updated_at)
    );

    expect(error).toBeNull();
    expect(data).toBe(false);
    const [after] = await fetchQuestions(billId);
    expect(after.normal_heading_texts).toEqual(["元の見出し"]);
    expect(after.is_published).toBe(true);
  });

  it("別の議案の問題は書き換えず false を返す", async () => {
    const billId = await createBillWithQuestions();
    const otherBillId = await createBillWithQuestions();
    const [a] = await fetchQuestions(billId);

    const { data } = await adminClient.rpc(
      "update_bill_diet_question_settings",
      settings(otherBillId, a.id, a.updated_at)
    );

    expect(data).toBe(false);
    expect((await fetchQuestions(billId))[0]).toEqual(a);
  });

  it("publishable key からは呼べない", async () => {
    const billId = await createBillWithQuestions();
    const [a] = await fetchQuestions(billId);
    const { error } = await getAnonClient().rpc(
      "update_bill_diet_question_settings",
      settings(billId, a.id, a.updated_at)
    );
    // 42501: insufficient_privilege
    expect(error?.code).toBe("42501");
  });
});
