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

  it("確認した時点の updatedAt を渡すと、議案の問題をまとめて公開でき、非公開にも戻せる", async () => {
    const bill = await createBill();
    await replaceTwo(bill.id);
    const { updatedAt } = await getResult(bill.id);

    const published = await registry.callTool<{ ok: boolean; count: number }>(
      "update_bill_diet_questions_publish_status",
      { billId: bill.id, isPublished: true, expectedUpdatedAt: updatedAt }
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

  it("確認した後に入れ替えがあると公開せず stale を返す", async () => {
    const bill = await createBill();
    await replaceTwo(bill.id, "古い問題");
    const { updatedAt } = await getResult(bill.id);
    await replaceTwo(bill.id, "新しい問題");

    expect(
      await registry.callTool("update_bill_diet_questions_publish_status", {
        billId: bill.id,
        isPublished: true,
        expectedUpdatedAt: updatedAt,
      })
    ).toEqual({ ok: false, reason: "stale" });
    expect((await getQuestions(bill.id)).map((q) => q.isPublished)).toEqual([
      false,
      false,
    ]);
  });

  it("公開するときに expectedUpdatedAt がないと公開しない", async () => {
    const bill = await createBill();
    await replaceTwo(bill.id);

    expect(
      await registry.callTool("update_bill_diet_questions_publish_status", {
        billId: bill.id,
        isPublished: true,
      })
    ).toEqual({ ok: false, reason: "expected_updated_at_required" });
  });

  it("問題がない議案を非公開にしようとすると ok=false を返す", async () => {
    const bill = await createBill();

    expect(
      await registry.callTool("update_bill_diet_questions_publish_status", {
        billId: bill.id,
        isPublished: false,
      })
    ).toEqual({ ok: false, reason: "not_found" });
  });
});
