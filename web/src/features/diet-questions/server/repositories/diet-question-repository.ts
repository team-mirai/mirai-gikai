import "server-only";

import { createAdminClient } from "@mirai-gikai/supabase";
import { SHOWN_EXCHANGE_COUNT } from "../../shared/utils/diet-question-utils";

/**
 * 議案の公開済みの国会での質疑を、問題・やり取りとも表示順で取得する（議案詳細ページ用）。
 */
export async function findPublishedDietQuestionsByBillId(billId: string) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bill_diet_questions")
    .select(
      `id, display_order, question, answer_summary, normal_heading_texts, hard_heading_texts,
      exchanges:bill_diet_exchanges(id, display_order, house, meeting_name, meeting_date, source_url, questioner_name, questioner_party, questioner_image_url, question_summary, question_text, answerer_name, answerer_title, answerer_image_url, answer_summary, answer_text),
      exchange_questioners:bill_diet_exchanges(questioner_name, questioner_party, questioner_image_url)`
    )
    .eq("bill_id", billId)
    .eq("is_published", true)
    .order("display_order")
    .order("display_order", { referencedTable: "exchanges" })
    .limit(SHOWN_EXCHANGE_COUNT, { referencedTable: "exchanges" })
    .order("display_order", { referencedTable: "exchange_questioners" });

  // 空配列を返すとエラー結果がキャッシュされ質疑が消えるため throw する
  if (error) {
    throw new Error(`Failed to fetch diet questions: ${error.message}`);
  }

  return data;
}
