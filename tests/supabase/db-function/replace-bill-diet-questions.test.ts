import { afterEach, describe, expect, it } from "vitest";
import {
  adminClient,
  cleanupTestBill,
  createTestBill,
  getAnonClient,
} from "../utils";

function exchange(questioner: string) {
  return {
    house: "HR",
    meeting_name: "内閣委員会",
    meeting_date: "2026-11-20",
    video_url: "https://example.com/video#t=100",
    source_url: "https://example.com/qa_001",
    questioner_name: questioner,
    questioner_party: "チームみらい",
    questioner_image_url: null,
    question_summary: "質問の要約",
    question_text: "質問の原文",
    answerer_name: "答弁者",
    answerer_title: "国家公安委員長",
    answerer_image_url: null,
    answer_summary: "答弁の要約",
    answer_text: "答弁の原文",
  };
}

function question(text: string, questioners: string[]) {
  return {
    question: text,
    answer_summary: `${text}への答弁のまとめ`,
    normal_heading_texts: ["やさしい版の見出し"],
    hard_heading_texts: [],
    exchanges: questioners.map(exchange),
  };
}

async function replace(billId: string, questions: unknown[]) {
  return adminClient.rpc("replace_bill_diet_questions", {
    p_bill_id: billId,
    p_questions: questions as never,
  });
}

async function fetchQuestions(billId: string) {
  const { data, error } = await adminClient
    .from("bill_diet_questions")
    .select("*, bill_diet_exchanges(*)")
    .eq("bill_id", billId)
    .order("display_order");
  if (error) throw new Error(`取得失敗: ${error.message}`);
  return data;
}

describe("replace_bill_diet_questions", () => {
  const billIds: string[] = [];

  async function createBillId() {
    const bill = await createTestBill();
    billIds.push(bill.id);
    return bill.id;
  }

  afterEach(async () => {
    for (const id of billIds.splice(0)) await cleanupTestBill(id);
  });

  it("渡した順に問題とやり取りの表示順を振り、非公開で入れる", async () => {
    const billId = await createBillId();
    const { error } = await replace(billId, [
      question("問題A", ["議員1", "議員2"]),
      question("問題B", ["議員3"]),
    ]);
    expect(error).toBeNull();

    const rows = await fetchQuestions(billId);
    expect(rows.map((r) => [r.display_order, r.question])).toEqual([
      [1, "問題A"],
      [2, "問題B"],
    ]);
    expect(rows.every((r) => r.is_published === false)).toBe(true);
    expect(rows[0].normal_heading_texts).toEqual(["やさしい版の見出し"]);
    expect(rows[0].hard_heading_texts).toEqual([]);
    expect(
      rows[0].bill_diet_exchanges
        .sort((a, b) => a.display_order - b.display_order)
        .map((x) => [x.display_order, x.questioner_name])
    ).toEqual([
      [1, "議員1"],
      [2, "議員2"],
    ]);
  });

  it("2回目は前の分を消して入れ替え、ほかの議案の分は残す", async () => {
    const billId = await createBillId();
    const otherBillId = await createBillId();
    expect(
      (await replace(billId, [question("古い問題", ["議員1"])])).error
    ).toBeNull();
    expect(
      (await replace(otherBillId, [question("別の議案の問題", ["議員1"])]))
        .error
    ).toBeNull();

    expect(
      (await replace(billId, [question("新しい問題", ["議員2"])])).error
    ).toBeNull();

    expect((await fetchQuestions(billId)).map((r) => r.question)).toEqual([
      "新しい問題",
    ]);
    expect((await fetchQuestions(otherBillId)).map((r) => r.question)).toEqual([
      "別の議案の問題",
    ]);
  });

  it("途中の行が不正なら何も変えない", async () => {
    const billId = await createBillId();
    expect(
      (await replace(billId, [question("残る問題", ["議員1"])])).error
    ).toBeNull();

    const broken = question("壊れた問題", ["議員2"]);
    broken.exchanges[0].house = "XX";
    const { error } = await replace(billId, [
      question("新しい問題", ["議員3"]),
      broken,
    ]);
    expect(error).not.toBeNull();

    expect((await fetchQuestions(billId)).map((r) => r.question)).toEqual([
      "残る問題",
    ]);
  });

  it("p_questions が null なら既存の分を消さずにエラーにする", async () => {
    const billId = await createBillId();
    expect(
      (await replace(billId, [question("残る問題", ["議員1"])])).error
    ).toBeNull();

    const { error } = await adminClient.rpc("replace_bill_diet_questions", {
      p_bill_id: billId,
      p_questions: null as never,
    });
    expect(error?.message).toContain("must be an array");

    expect((await fetchQuestions(billId)).map((r) => r.question)).toEqual([
      "残る問題",
    ]);
  });

  it("やり取りのない問題があれば何も入れない", async () => {
    const billId = await createBillId();
    const { error } = await replace(billId, [
      question("問題A", ["議員1"]),
      question("やり取りのない問題", []),
    ]);
    expect(error?.message).toContain("at least one exchange");

    expect(await fetchQuestions(billId)).toEqual([]);
  });

  it("publishable key からは呼べない", async () => {
    const billId = await createBillId();
    const { error } = await getAnonClient().rpc("replace_bill_diet_questions", {
      p_bill_id: billId,
      p_questions: [],
    });
    // 42501: insufficient_privilege
    expect(error?.code).toBe("42501");
  });
});
