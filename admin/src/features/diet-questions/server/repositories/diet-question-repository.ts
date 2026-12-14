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
 * 議案の国会での質疑をまとめて公開・非公開にする。変えた問題の数を返す。
 */
export async function updateDietQuestionsPublishStatus(
  billId: string,
  isPublished: boolean
) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bill_diet_questions")
    .update({ is_published: isPublished })
    .eq("bill_id", billId)
    .select("id");

  if (error) {
    throw new Error(
      `Failed to update diet questions publish status: ${error.message}`
    );
  }

  return data.length;
}
