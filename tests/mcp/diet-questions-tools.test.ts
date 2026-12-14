import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { registerDietQuestionsTools } from "../../admin/src/features/mcp/server/tools/register-diet-questions-tools";
import { cleanupTestBill, createTestBill } from "../supabase/utils";
import { createTestRegistry, type TestMcpRegistry } from "./utils";

type QuestionOutput = {
  displayOrder: number;
  question: string;
  answerSummary: string;
  normalHeadingTexts: string[];
  hardHeadingTexts: string[];
  isPublished: boolean;
  exchanges: { displayOrder: number; questionerName: string }[];
};

function exchange(questionerName: string) {
  return {
    house: "HR",
    meetingName: "内閣委員会",
    meetingDate: "2026-11-20",
    videoUrl: "https://example.com/video",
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

  it("入れ替えた問題とやり取りを、表示順で非公開のまま返す", async () => {
    const bill = await createBill();

    await registry.callTool("replace_bill_diet_questions", {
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
        isPublished: false,
        exchanges: [
          { displayOrder: 1, questionerName: "議員2" },
          { displayOrder: 2, questionerName: "議員1" },
        ],
      },
      { displayOrder: 2, question: "問題B", isPublished: false },
    ]);
  });

  async function replaceTwo(billId: string, prefix = "問題") {
    await registry.callTool("replace_bill_diet_questions", {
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

  async function publish(billId: string, expectedUpdatedAt: string | null) {
    return registry.callTool("publish_bill_diet_questions", {
      billId,
      expectedUpdatedAt,
    });
  }

  it("確認した時点の updatedAt を渡すと、議案の問題をまとめて公開でき、非公開にも戻せる", async () => {
    const bill = await createBill();
    await replaceTwo(bill.id);
    const { updatedAt } = await getResult(bill.id);

    expect(await publish(bill.id, updatedAt)).toMatchObject({
      ok: true,
      count: 2,
    });
    expect((await getQuestions(bill.id)).map((q) => q.isPublished)).toEqual([
      true,
      true,
    ]);

    expect(
      await registry.callTool("unpublish_bill_diet_questions", {
        billId: bill.id,
      })
    ).toMatchObject({ ok: true, count: 2 });
    expect((await getQuestions(bill.id)).map((q) => q.isPublished)).toEqual([
      false,
      false,
    ]);
  });

  it("確認した後に入れ替えがあると公開せず stale を返す", async () => {
    const bill = await createBill();
    await replaceTwo(bill.id, "古い問題");
    const { updatedAt } = await getResult(bill.id);
    await replaceTwo(bill.id, "新しい問題");

    expect(await publish(bill.id, updatedAt)).toEqual({
      ok: false,
      reason: "stale",
    });
    expect((await getQuestions(bill.id)).map((q) => q.isPublished)).toEqual([
      false,
      false,
    ]);
  });

  it("公開済みの議案をもう一度公開しようとすると already_published を返す", async () => {
    const bill = await createBill();
    await replaceTwo(bill.id);
    const { updatedAt } = await getResult(bill.id);
    await publish(bill.id, updatedAt);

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

  it("存在しない議案には入れ替えず not_found を返す", async () => {
    expect(
      await registry.callTool("replace_bill_diet_questions", {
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
