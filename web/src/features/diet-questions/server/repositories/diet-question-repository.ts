import "server-only";

import { createAdminClient } from "@mirai-gikai/supabase";
import {
  MIRAI_PARTY,
  SHOWN_EXCHANGE_COUNT,
} from "../../shared/utils/diet-question-utils";

const EXCHANGE_COLUMNS =
  "id, display_order, house, meeting_name, meeting_date, source_url, questioner_name, questioner_party, questioner_image_url, question_summary, question_text, answerer_name, answerer_title, answerer_image_url, answer_summary, answer_text";

/**
 * 議案の公開済みの国会での質疑を、問題・やり取りとも表示順で取得する（議案詳細ページ用）。
 * やり取りの中身は、表示順の先頭の数件と、チームみらいの議員の数件だけを取る
 */
export async function findPublishedDietQuestionsByBillId(billId: string) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bill_diet_questions")
    .select(
      `id, display_order, question, answer_summary, normal_heading_texts, hard_heading_texts,
      exchanges:bill_diet_exchanges(${EXCHANGE_COLUMNS}),
      mirai_exchanges:bill_diet_exchanges(${EXCHANGE_COLUMNS}),
      exchange_questioners:bill_diet_exchanges(questioner_name, questioner_party, questioner_image_url)`
    )
    .eq("bill_id", billId)
    .eq("is_published", true)
    // 埋め込みの行だけを絞る。!inner を付けると、チームみらいの議員がいない問題ごと消える
    .eq("mirai_exchanges.questioner_party", MIRAI_PARTY)
    .order("display_order")
    .order("display_order", { referencedTable: "exchanges" })
    .limit(SHOWN_EXCHANGE_COUNT, { referencedTable: "exchanges" })
    .order("display_order", { referencedTable: "mirai_exchanges" })
    .limit(SHOWN_EXCHANGE_COUNT, { referencedTable: "mirai_exchanges" })
    .order("display_order", { referencedTable: "exchange_questioners" });

  // 空配列を返すとエラー結果がキャッシュされ質疑が消えるため throw する
  if (error) {
    throw new Error(`Failed to fetch diet questions: ${error.message}`);
  }

  return data;
}
