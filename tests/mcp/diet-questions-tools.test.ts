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
    meetingName: "衆議院 内閣委員会",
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

  async function getQuestions(billId: string) {
    const result = await registry.callTool<{ questions: QuestionOutput[] }>(
      "get_bill_diet_questions",
      { billId }
    );
    return result.questions;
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

  it("議案の問題をまとめて公開・非公開にできる", async () => {
    const bill = await createBill();
    await registry.callTool("replace_bill_diet_questions", {
      billId: bill.id,
      questions: [
        {
          question: "問題A",
          answerSummary: "まとめ",
          exchanges: [exchange("議員1")],
        },
        {
          question: "問題B",
          answerSummary: "まとめ",
          exchanges: [exchange("議員2")],
        },
      ],
    });

    const published = await registry.callTool<{ ok: boolean; count: number }>(
      "update_bill_diet_questions_publish_status",
      { billId: bill.id, isPublished: true }
    );
    expect(published).toMatchObject({ ok: true, count: 2 });
    expect((await getQuestions(bill.id)).map((q) => q.isPublished)).toEqual([
      true,
      true,
    ]);

    await registry.callTool("update_bill_diet_questions_publish_status", {
      billId: bill.id,
      isPublished: false,
    });
    expect((await getQuestions(bill.id)).map((q) => q.isPublished)).toEqual([
      false,
      false,
    ]);
  });

  it("問題がない議案を公開しようとすると ok=false を返す", async () => {
    const bill = await createBill();

    expect(
      await registry.callTool("update_bill_diet_questions_publish_status", {
        billId: bill.id,
        isPublished: true,
      })
    ).toEqual({ ok: false, reason: "not_found" });
  });
});
