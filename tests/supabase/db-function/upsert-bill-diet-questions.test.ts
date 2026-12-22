import { afterEach, describe, expect, it } from "vitest";
import {
  adminClient,
  cleanupTestBill,
  createTestBill,
  getAnonClient,
} from "../utils";

function exchange(questioner: string, qaNumber: number) {
  return {
    house: "HR",
    meeting_name: "内閣委員会",
    meeting_date: "2026-11-20",
    video_url: "https://example.com/video#t=100",
    source_url: `https://example.com/meetings/1/#qa_${qaNumber}`,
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

type ExchangePayload = ReturnType<typeof exchange>;

function question(
  text: string,
  exchanges: ExchangePayload[],
  id?: string
): Record<string, unknown> {
  return {
    ...(id ? { id } : {}),
    question: text,
    answer_summary: `${text}への答弁のまとめ`,
    normal_heading_texts: ["やさしい版の見出し"],
    hard_heading_texts: [],
    exchanges,
  };
}

async function upsert(billId: string, questions: unknown) {
  return adminClient.rpc("upsert_bill_diet_questions", {
    p_bill_id: billId,
    p_questions: questions as never,
  });
}

async function fetchQuestions(billId: string) {
  const { data, error } = await adminClient
    .from("bill_diet_questions")
    .select("*, bill_diet_exchanges(*)")
    .eq("bill_id", billId)
    .order("display_order")
    .order("display_order", { referencedTable: "bill_diet_exchanges" });
  if (error) throw new Error(`取得失敗: ${error.message}`);
  return data;
}

describe("upsert_bill_diet_questions", () => {
  const billIds: string[] = [];

  async function createBillId() {
    const bill = await createTestBill();
    billIds.push(bill.id);
    return bill.id;
  }

  afterEach(async () => {
    for (const id of billIds.splice(0)) await cleanupTestBill(id);
  });

  it("空の議案には、渡した順に表示順を振って公開で入れる", async () => {
    const billId = await createBillId();
    const { data, error } = await upsert(billId, [
      question("問題A", [exchange("議員1", 1), exchange("議員2", 2)]),
      question("問題B", [exchange("議員3", 3)]),
    ]);
    expect(error).toBeNull();
    expect(data).toEqual({
      inserted_questions: 2,
      updated_questions: 0,
      inserted_exchanges: 3,
      skipped_exchanges: 0,
    });

    const rows = await fetchQuestions(billId);
    expect(rows.map((r) => [r.display_order, r.question])).toEqual([
      [1, "問題A"],
      [2, "問題B"],
    ]);
    expect(rows.every((r) => r.is_published === true)).toBe(true);
    expect(rows[0].normal_heading_texts).toEqual(["やさしい版の見出し"]);
    expect(
      rows[0].bill_diet_exchanges.map((x) => [
        x.display_order,
        x.questioner_name,
      ])
    ).toEqual([
      [1, "議員1"],
      [2, "議員2"],
    ]);
  });

  it("既存の問題がすべて非公開の議案では、新しい問題も非公開で足す", async () => {
    const billId = await createBillId();
    await upsert(billId, [question("問題A", [exchange("議員1", 1)])]);
    const [first] = await fetchQuestions(billId);
    await adminClient
      .from("bill_diet_questions")
      .update({ is_published: false })
      .eq("id", first.id);

    const { error } = await upsert(billId, [
      question("問題A", [], first.id),
      question("新しい問題", [exchange("議員2", 2)]),
    ]);
    expect(error).toBeNull();

    const rows = await fetchQuestions(billId);
    expect(rows.map((r) => [r.question, r.is_published])).toEqual([
      ["問題A", false],
      ["新しい問題", false],
    ]);
  });

  it("2回目は既存の問題の id と公開状態を残して中身を上書きし、やり取りを後ろに足し、同じ出典のやり取りは飛ばす", async () => {
    const billId = await createBillId();
    await upsert(billId, [question("問題A", [exchange("議員1", 1)])]);
    const [first] = await fetchQuestions(billId);
    await adminClient
      .from("bill_diet_questions")
      .update({ is_published: true })
      .eq("id", first.id);

    const { data, error } = await upsert(billId, [
      question(
        "問題A（更新）",
        [exchange("議員1", 1), exchange("議員4", 4)],
        first.id
      ),
      question("新しい問題", [exchange("議員5", 5)]),
    ]);
    expect(error).toBeNull();
    expect(data).toEqual({
      inserted_questions: 1,
      updated_questions: 1,
      inserted_exchanges: 2,
      skipped_exchanges: 1,
    });

    const rows = await fetchQuestions(billId);
    expect(
      rows.map((r) => [r.id === first.id, r.question, r.is_published])
    ).toEqual([
      [true, "問題A（更新）", true],
      [false, "新しい問題", true],
    ]);
    expect(
      rows[0].bill_diet_exchanges.map((x) => [
        x.display_order,
        x.questioner_name,
      ])
    ).toEqual([
      [1, "議員1"],
      [2, "議員4"],
    ]);
  });

  it("登録済みのやり取りには、渡された顔写真の URL だけを入れ直し、渡されなければ今の URL を残す", async () => {
    const billId = await createBillId();
    await upsert(billId, [
      question("問題A", [
        exchange("議員1", 1),
        {
          ...exchange("議員2", 2),
          answerer_image_url: "https://example.com/answerer-old.png",
        } as ExchangePayload,
      ]),
    ]);
    const [first] = await fetchQuestions(billId);

    const { data, error } = await upsert(billId, [
      question(
        "問題A",
        [
          {
            ...exchange("議員1", 1),
            question_summary: "書き換えない要約",
            questioner_image_url: "https://example.com/questioner.png",
          } as ExchangePayload,
          exchange("議員2", 2),
        ],
        first.id
      ),
    ]);
    expect(error).toBeNull();
    expect(data).toEqual({
      inserted_questions: 0,
      updated_questions: 1,
      inserted_exchanges: 0,
      skipped_exchanges: 2,
    });

    const [row] = await fetchQuestions(billId);
    expect(
      row.bill_diet_exchanges.map((x) => [
        x.question_summary,
        x.questioner_image_url,
        x.answerer_image_url,
      ])
    ).toEqual([
      ["質問の要約", "https://example.com/questioner.png", null],
      ["質問の要約", null, "https://example.com/answerer-old.png"],
    ]);
  });

  it("既存の問題の並びを入れ替えられる", async () => {
    const billId = await createBillId();
    await upsert(billId, [
      question("問題A", [exchange("議員1", 1)]),
      question("問題B", [exchange("議員2", 2)]),
    ]);
    const [a, b] = await fetchQuestions(billId);

    const { error } = await upsert(billId, [
      question("問題B", [], b.id),
      question("問題A", [], a.id),
    ]);
    expect(error).toBeNull();

    expect((await fetchQuestions(billId)).map((r) => r.question)).toEqual([
      "問題B",
      "問題A",
    ]);
  });

  it("既存の問題が抜けていれば何も変えない", async () => {
    const billId = await createBillId();
    await upsert(billId, [
      question("問題A", [exchange("議員1", 1)]),
      question("問題B", [exchange("議員2", 2)]),
    ]);
    const [a] = await fetchQuestions(billId);

    const { error } = await upsert(billId, [
      question("問題A（更新）", [], a.id),
    ]);
    expect(error?.message).toContain("existing question");

    expect((await fetchQuestions(billId)).map((r) => r.question)).toEqual([
      "問題A",
      "問題B",
    ]);
  });

  it("ほかの議案の問題の id を渡すとエラーにする", async () => {
    const billId = await createBillId();
    const otherBillId = await createBillId();
    await upsert(otherBillId, [
      question("別の議案の問題", [exchange("議員1", 1)]),
    ]);
    const [other] = await fetchQuestions(otherBillId);

    const { error } = await upsert(billId, [
      question("問題", [exchange("議員2", 2)], other.id),
    ]);
    expect(error?.message).toContain("does not belong");

    expect(await fetchQuestions(billId)).toEqual([]);
    expect((await fetchQuestions(otherBillId)).map((r) => r.question)).toEqual([
      "別の議案の問題",
    ]);
  });

  it("新しい問題のやり取りがすべて登録済みなら何も入れない", async () => {
    const billId = await createBillId();
    await upsert(billId, [question("問題A", [exchange("議員1", 1)])]);
    const [a] = await fetchQuestions(billId);

    const { error } = await upsert(billId, [
      question("問題A", [], a.id),
      question("新しい問題", [exchange("議員1", 1)]),
    ]);
    expect(error?.message).toContain("at least one exchange");

    expect((await fetchQuestions(billId)).map((r) => r.question)).toEqual([
      "問題A",
    ]);
  });

  it("途中の行が不正なら何も変えない", async () => {
    const billId = await createBillId();
    await upsert(billId, [question("残る問題", [exchange("議員1", 1)])]);
    const [kept] = await fetchQuestions(billId);

    const broken = exchange("議員2", 2);
    broken.house = "XX";
    const { error } = await upsert(billId, [
      question("書き換えた問題", [], kept.id),
      question("壊れた問題", [broken]),
    ]);
    expect(error).not.toBeNull();

    expect((await fetchQuestions(billId)).map((r) => r.question)).toEqual([
      "残る問題",
    ]);
  });

  it("p_questions が null なら何も変えずにエラーにする", async () => {
    const billId = await createBillId();
    await upsert(billId, [question("残る問題", [exchange("議員1", 1)])]);

    const { error } = await upsert(billId, null);
    expect(error?.message).toContain("must be an array");

    expect((await fetchQuestions(billId)).map((r) => r.question)).toEqual([
      "残る問題",
    ]);
  });

  it("publishable key からは呼べない", async () => {
    const billId = await createBillId();
    const { error } = await getAnonClient().rpc("upsert_bill_diet_questions", {
      p_bill_id: billId,
      p_questions: [],
    });
    // 42501: insufficient_privilege
    expect(error?.code).toBe("42501");
  });
});
