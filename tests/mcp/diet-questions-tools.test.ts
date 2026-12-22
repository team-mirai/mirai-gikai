import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { registerDietQuestionsTools } from "../../admin/src/features/mcp/server/tools/register-diet-questions-tools";
import { cleanupTestBill, createTestBill } from "../supabase/utils";
import { createTestRegistry, type TestMcpRegistry } from "./utils";

type QuestionOutput = {
  id: string;
  displayOrder: number;
  question: string;
  answerSummary: string;
  normalHeadingTexts: string[];
  hardHeadingTexts: string[];
  isPublished: boolean;
  exchanges: {
    displayOrder: number;
    questionerName: string;
    sourceUrl: string;
  }[];
};

let qaNumber = 0;

function exchange(questionerName: string) {
  qaNumber += 1;
  return {
    house: "HR",
    meetingName: "内閣委員会",
    meetingDate: "2026-11-20",
    videoUrl: "https://example.com/video",
    sourceUrl: `https://example.com/meetings/1/#qa_${qaNumber}`,
    questionerName,
    questionSummary: "質問の要約",
    questionText: "質問の原文",
    answererName: "答弁者",
    answererTitle: "国家公安委員長",
    answerSummary: "答弁の要約",
    answerText: "答弁の原文",
  };
}

describe("MCP diet-questions tools", () => {
  let registry: TestMcpRegistry;
  const billIds: string[] = [];

  beforeEach(() => {
    registry = createTestRegistry();
    registerDietQuestionsTools(registry.asMcpServer());
  });

  afterEach(async () => {
    // bill_diet_questions は bills への ON DELETE CASCADE なので bill 削除で一緒に消える
    for (const id of billIds.splice(0)) await cleanupTestBill(id);
  });

  async function createBill() {
    const bill = await createTestBill();
    billIds.push(bill.id);
    return bill;
  }

  async function getResult(billId: string) {
    return registry.callTool<{
      updatedAt: string | null;
      questions: QuestionOutput[];
    }>("get_bill_diet_questions", { billId });
  }

  async function getQuestions(billId: string) {
    return (await getResult(billId)).questions;
  }

  it("未設定の議案は空の配列を返す", async () => {
    const bill = await createBill();

    expect(await getQuestions(bill.id)).toEqual([]);
  });

  it("足した問題とやり取りを、表示順で公開して返す", async () => {
    const bill = await createBill();

    await registry.callTool("upsert_bill_diet_questions", {
      billId: bill.id,
      questions: [
        {
          question: "問題A",
          answerSummary: "まとめA",
          normalHeadingTexts: ["見出しA"],
          exchanges: [exchange("議員2"), exchange("議員1")],
        },
        {
          question: "問題B",
          answerSummary: "まとめB",
          exchanges: [exchange("議員3")],
        },
      ],
    });

    expect(await getQuestions(bill.id)).toMatchObject([
      {
        displayOrder: 1,
        question: "問題A",
        answerSummary: "まとめA",
        normalHeadingTexts: ["見出しA"],
        hardHeadingTexts: [],
        isPublished: true,
        exchanges: [
          { displayOrder: 1, questionerName: "議員2" },
          { displayOrder: 2, questionerName: "議員1" },
        ],
      },
      { displayOrder: 2, question: "問題B", isPublished: true },
    ]);
  });

  async function upsertTwo(billId: string, prefix = "問題") {
    await registry.callTool("upsert_bill_diet_questions", {
      billId,
      questions: [
        {
          question: `${prefix}A`,
          answerSummary: "まとめ",
          exchanges: [exchange("議員1")],
        },
        {
          question: `${prefix}B`,
          answerSummary: "まとめ",
          exchanges: [exchange("議員2")],
        },
      ],
    });
  }

  async function unpublish(billId: string) {
    return registry.callTool("unpublish_bill_diet_questions", { billId });
  }

  async function upsertTwoHidden(billId: string) {
    await upsertTwo(billId);
    await unpublish(billId);
  }

  async function publish(billId: string, expectedUpdatedAt: string | null) {
    return registry.callTool("publish_bill_diet_questions", {
      billId,
      expectedUpdatedAt,
    });
  }

  it("議案の問題をまとめて非公開にでき、確認した時点の updatedAt を渡すと公開に戻せる", async () => {
    const bill = await createBill();
    await upsertTwo(bill.id);

    expect(await unpublish(bill.id)).toMatchObject({ ok: true, count: 2 });
    expect((await getQuestions(bill.id)).map((q) => q.isPublished)).toEqual([
      false,
      false,
    ]);

    const { updatedAt } = await getResult(bill.id);
    expect(await publish(bill.id, updatedAt)).toMatchObject({
      ok: true,
      count: 2,
    });
    expect((await getQuestions(bill.id)).map((q) => q.isPublished)).toEqual([
      true,
      true,
    ]);
  });

  it("確認した後に書き換えがあると公開せず stale を返す", async () => {
    const bill = await createBill();
    await upsertTwoHidden(bill.id);
    const { updatedAt, questions } = await getResult(bill.id);
    await registry.callTool("upsert_bill_diet_questions", {
      billId: bill.id,
      questions: questions.map((q) => ({
        id: q.id,
        question: `${q.question}（更新）`,
        answerSummary: q.answerSummary,
      })),
    });

    expect(await publish(bill.id, updatedAt)).toEqual({
      ok: false,
      reason: "stale",
    });
    expect((await getQuestions(bill.id)).map((q) => q.isPublished)).toEqual([
      false,
      false,
    ]);
  });

  it("公開中の議案に足すと、既存の問題は公開のまま残り、新しい問題もすぐ公開される", async () => {
    const bill = await createBill();
    await upsertTwo(bill.id);
    const before = await getQuestions(bill.id);
    const duplicated = exchange("議員1");
    duplicated.sourceUrl = before[0].exchanges[0].sourceUrl;

    const result = await registry.callTool("upsert_bill_diet_questions", {
      billId: bill.id,
      questions: [
        {
          question: "新しい問題",
          answerSummary: "まとめ",
          exchanges: [exchange("議員3")],
        },
        ...before.map((q, i) => ({
          id: q.id,
          question: q.question,
          answerSummary: q.answerSummary,
          exchanges: i === 0 ? [duplicated, exchange("議員4")] : [],
        })),
      ],
    });
    expect(result).toMatchObject({
      ok: true,
      insertedQuestions: 1,
      updatedQuestions: 2,
      insertedExchanges: 2,
      skippedExchanges: 1,
    });

    const after = await getQuestions(bill.id);
    expect(after.map((q) => [q.question, q.isPublished])).toEqual([
      ["新しい問題", true],
      ["問題A", true],
      ["問題B", true],
    ]);
    expect(after[1].exchanges.map((x) => x.questionerName)).toEqual([
      "議員1",
      "議員4",
    ]);
    expect(after.map((q) => q.id).slice(1)).toEqual(before.map((q) => q.id));
  });

  it("非公開にした議案に足すと、新しい問題も非公開で入る", async () => {
    const bill = await createBill();
    await upsertTwoHidden(bill.id);
    const before = await getQuestions(bill.id);

    await registry.callTool("upsert_bill_diet_questions", {
      billId: bill.id,
      questions: [
        ...before.map((q) => ({
          id: q.id,
          question: q.question,
          answerSummary: q.answerSummary,
        })),
        {
          question: "新しい問題",
          answerSummary: "まとめ",
          exchanges: [exchange("議員3")],
        },
      ],
    });

    expect(
      (await getQuestions(bill.id)).map((q) => [q.question, q.isPublished])
    ).toEqual([
      ["問題A", false],
      ["問題B", false],
      ["新しい問題", false],
    ]);
  });

  it("新しい問題にやり取りがなければ入力エラーにする", async () => {
    const bill = await createBill();

    await expect(
      registry.callTool("upsert_bill_diet_questions", {
        billId: bill.id,
        questions: [{ question: "問題", answerSummary: "まとめ" }],
      })
    ).rejects.toThrow();
    expect(await getQuestions(bill.id)).toEqual([]);
  });

  it("公開済みの議案を公開しようとすると already_published を返す", async () => {
    const bill = await createBill();
    await upsertTwo(bill.id);
    const { updatedAt } = await getResult(bill.id);

    expect(await publish(bill.id, updatedAt)).toEqual({
      ok: false,
      reason: "already_published",
    });
  });

  it("問題がない議案は、公開も非公開も not_found を返す", async () => {
    const bill = await createBill();

    expect(await publish(bill.id, new Date().toISOString())).toEqual({
      ok: false,
      reason: "not_found",
    });
    expect(
      await registry.callTool("unpublish_bill_diet_questions", {
        billId: bill.id,
      })
    ).toEqual({ ok: false, reason: "not_found" });
  });

  it("存在しない議案には足さず not_found を返す", async () => {
    expect(
      await registry.callTool("upsert_bill_diet_questions", {
        billId: "00000000-0000-4000-8000-000000000000",
        questions: [
          {
            question: "問題",
            answerSummary: "まとめ",
            exchanges: [exchange("議員1")],
          },
        ],
      })
    ).toEqual({ ok: false, reason: "not_found" });
  });
});
