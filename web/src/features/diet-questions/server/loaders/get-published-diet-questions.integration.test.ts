import {
  adminClient,
  cleanupTestBill,
  createTestBill,
} from "@test-utils/utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  MIRAI_PARTY,
  SHOWN_EXCHANGE_COUNT,
} from "../../shared/utils/diet-question-utils";

vi.mock("next/cache", () => ({
  unstable_cache: (fn: (...args: never[]) => unknown) => fn,
}));
const { getPublishedDietQuestions } = await import(
  "./get-published-diet-questions"
);

let qaNumber = 0;

function exchange(questionerName: string, party: string | null = null) {
  qaNumber += 1;
  return {
    house: "HR",
    source_url: `https://example.com/meetings/1/#qa_${qaNumber}`,
    meeting_name: "内閣委員会",
    meeting_date: "2026-11-06",
    questioner_name: questionerName,
    questioner_party: party,
    question_summary: `${questionerName}の質問`,
    question_text: `${questionerName}の質問の原文`,
    answerer_name: "答弁者",
    answer_summary: "答弁",
    answer_text: "答弁の原文",
  };
}

async function upsertQuestions(
  billId: string,
  questions: {
    question: string;
    questioners: string[];
    /** 質問者の名前ごとの政党。書かなければ政党なし */
    parties?: Record<string, string>;
  }[]
) {
  const { error } = await adminClient.rpc("upsert_bill_diet_questions", {
    p_bill_id: billId,
    p_questions: questions.map((q) => ({
      question: q.question,
      answer_summary: `${q.question}のまとめ`,
      exchanges: q.questioners.map((name) =>
        exchange(name, q.parties?.[name] ?? null)
      ),
    })) as never,
  });
  if (error) throw new Error(`投入失敗: ${error.message}`);
}

async function unpublish(billId: string) {
  const { error } = await adminClient
    .from("bill_diet_questions")
    .update({ is_published: false })
    .eq("bill_id", billId);
  if (error) throw new Error(`非公開失敗: ${error.message}`);
}

describe("getPublishedDietQuestions 統合テスト", () => {
  const billIds: string[] = [];

  async function createBillId() {
    const bill = await createTestBill();
    billIds.push(bill.id);
    return bill.id;
  }

  afterEach(async () => {
    for (const id of billIds.splice(0)) await cleanupTestBill(id);
  });

  it("問題を表示順で返し、やり取りの中身は先頭の数件だけ、質問者は全件返す", async () => {
    const billId = await createBillId();
    const many = ["議員1", "議員2", "議員3", "議員4", "議員5"];
    await upsertQuestions(billId, [
      { question: "問題A", questioners: many },
      { question: "問題B", questioners: ["議員6"] },
    ]);

    const result = await getPublishedDietQuestions(billId);

    expect(result.map((q) => q.question)).toEqual(["問題A", "問題B"]);
    expect(result[0].exchanges.map((x) => x.questioner_name)).toEqual(
      many.slice(0, SHOWN_EXCHANGE_COUNT)
    );
    expect(
      result[0].exchange_questioners.map((x) => x.questioner_name)
    ).toEqual(many);
  });

  it("チームみらいの議員のやり取りを、表示順の後ろにあっても先頭に入れる", async () => {
    const billId = await createBillId();
    await upsertQuestions(billId, [
      {
        question: "問題A",
        questioners: ["議員1", "議員2", "議員3", "議員4", "議員M"],
        parties: { 議員M: MIRAI_PARTY },
      },
    ]);

    const [result] = await getPublishedDietQuestions(billId);

    expect(result.exchanges.map((x) => x.questioner_name)).toEqual([
      "議員M",
      "議員1",
      "議員2",
    ]);
  });

  it("非公開の問題は返さない", async () => {
    const billId = await createBillId();
    await upsertQuestions(billId, [
      { question: "非公開の問題", questioners: ["議員1"] },
    ]);
    await unpublish(billId);

    expect(await getPublishedDietQuestions(billId)).toEqual([]);
  });
});
