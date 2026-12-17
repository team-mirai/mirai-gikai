import "server-only";

import { createAdminClient } from "@mirai-gikai/supabase";
import type { DietQuestionInput } from "../../shared/types";
import { toUpsertDietQuestionsPayload } from "../../shared/utils/to-upsert-diet-questions-payload";

/**
 * 議案の国会での質疑を、問題・やり取りとも表示順で返す。
 */
export async function findDietQuestionsByBillId(billId: string) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bill_diet_questions")
    .select("*, bill_diet_exchanges(*)")
    .eq("bill_id", billId)
    .order("display_order")
    .order("display_order", { referencedTable: "bill_diet_exchanges" });

  if (error) {
    throw new Error(`Failed to fetch diet questions: ${error.message}`);
  }

  return data;
}

/**
 * 議案の国会での質疑を、渡した並びに揃える。既存の問題は id を残して中身を上書きし、
 * 新しい問題はすぐ公開する（議案ごと非公開にしているときは非公開で足す）。やり取りは国会超速報のリンクが未登録のものだけ足す。
 */
export async function upsertDietQuestions(
  billId: string,
  questions: DietQuestionInput[]
) {
  const supabase = createAdminClient();
  const { data, error } = await supabase.rpc("upsert_bill_diet_questions", {
    p_bill_id: billId,
    p_questions: toUpsertDietQuestionsPayload(questions),
  });

  if (error) {
    throw new Error(`Failed to upsert diet questions: ${error.message}`);
  }

  return data as {
    inserted_questions: number;
    updated_questions: number;
    inserted_exchanges: number;
    skipped_exchanges: number;
  };
}

/**
 * 議案の国会での質疑の件数と、公開済みの件数を返す。
 */
export async function countDietQuestionsByBillId(billId: string) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bill_diet_questions")
    .select("is_published")
    .eq("bill_id", billId);

  if (error) {
    throw new Error(`Failed to count diet questions: ${error.message}`);
  }

  return {
    total: data.length,
    published: data.filter((q) => q.is_published).length,
  };
}

/**
 * 議案の非公開の国会での質疑を、expectedUpdatedAt から書き換わっていなければまとめて公開する。
 * 1回の upsert で書き換えた行は同じ updated_at を持つ。公開した問題の数を返す。
 */
export async function publishDietQuestionsIfUnchanged(
  billId: string,
  expectedUpdatedAt: string
) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bill_diet_questions")
    .update({ is_published: true })
    .eq("bill_id", billId)
    .eq("is_published", false)
    .eq("updated_at", expectedUpdatedAt)
    .select("id");

  if (error) {
    throw new Error(`Failed to publish diet questions: ${error.message}`);
  }

  return data.length;
}

/**
 * 議案の公開中の国会での質疑をまとめて非公開にする。非公開にした問題の数を返す。
 */
export async function unpublishDietQuestions(billId: string) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bill_diet_questions")
    .update({ is_published: false })
    .eq("bill_id", billId)
    .eq("is_published", true)
    .select("id");

  if (error) {
    throw new Error(`Failed to unpublish diet questions: ${error.message}`);
  }

  return data.length;
}
