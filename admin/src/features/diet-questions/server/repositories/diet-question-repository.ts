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
 * 議案の国会での質疑をまとめて非公開にする。変えた問題の数を返す。
 */
export async function unpublishDietQuestions(billId: string) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bill_diet_questions")
    .update({ is_published: false })
    .eq("bill_id", billId)
    .select("id");

  if (error) {
    throw new Error(`Failed to unpublish diet questions: ${error.message}`);
  }

  return data.length;
}

/**
 * 議案の国会での質疑をまとめて公開する。expectedUpdatedAt より後に書き換わった問題が
 * あれば公開しない。公開した問題の数を返す（公開しなかったときは 0）。
 */
export async function publishDietQuestionsIfUnchanged(
  billId: string,
  expectedUpdatedAt: string
) {
  const supabase = createAdminClient();
  const { count, error: countError } = await supabase
    .from("bill_diet_questions")
    .select("id", { count: "exact", head: true })
    .eq("bill_id", billId)
    .gt("updated_at", expectedUpdatedAt);

  if (countError) {
    throw new Error(`Failed to check diet questions: ${countError.message}`);
  }
  if ((count ?? 0) > 0) {
    return 0;
  }

  // 確認と更新の間に入れ替えが走ると古い行は消え、新しい行は expectedUpdatedAt より後になるので、
  // 何も公開されない
  const { data, error } = await supabase
    .from("bill_diet_questions")
    .update({ is_published: true })
    .eq("bill_id", billId)
    .lte("updated_at", expectedUpdatedAt)
    .select("id");

  if (error) {
    throw new Error(`Failed to publish diet questions: ${error.message}`);
  }

  return data.length;
}
