import "server-only";

import { createAdminClient } from "@mirai-gikai/supabase";
import type { DietQuestionInput } from "../../shared/types";
import { toReplaceDietQuestionsPayload } from "../../shared/utils/to-replace-diet-questions-payload";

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
 * 議案の国会での質疑を、渡した内容にまるごと入れ替える。入れ替えた分は非公開になる。
 */
export async function replaceDietQuestions(
  billId: string,
  questions: DietQuestionInput[]
) {
  const supabase = createAdminClient();
  const { error } = await supabase.rpc("replace_bill_diet_questions", {
    p_bill_id: billId,
    p_questions: toReplaceDietQuestionsPayload(questions),
  });

  if (error) {
    throw new Error(`Failed to replace diet questions: ${error.message}`);
  }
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
 * 1回の入れ替えで入った行は同じ updated_at を持つ。公開した問題の数を返す。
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
