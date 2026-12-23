import type { Database } from "@mirai-gikai/supabase";

type QuestionRow = Database["public"]["Tables"]["bill_diet_questions"]["Row"];
type ExchangeRow = Database["public"]["Tables"]["bill_diet_exchanges"]["Row"];

export type DietExchange = Pick<
  ExchangeRow,
  | "id"
  | "display_order"
  | "house"
  | "meeting_name"
  | "meeting_date"
  | "source_url"
  | "questioner_name"
  | "questioner_party"
  | "questioner_image_url"
  | "question_summary"
  | "question_text"
  | "answerer_name"
  | "answerer_title"
  | "answerer_image_url"
  | "answer_summary"
  | "answer_text"
>;

export type DietExchangeQuestioner = Pick<
  ExchangeRow,
  "questioner_name" | "questioner_party" | "questioner_image_url"
>;

/** 公開サイトに出す、国会で問われた論点（公開済みのものだけ） */
export type PublishedDietQuestion = Pick<
  QuestionRow,
  | "id"
  | "display_order"
  | "question"
  | "answer_summary"
  | "normal_heading_texts"
  | "hard_heading_texts"
> & {
  /** 吹き出しで見せる数件のやり取り。チームみらいの議員のやり取りが先に来る */
  exchanges: DietExchange[];
  /** すべてのやり取りの質問者。件数と議員の一覧に使う */
  exchange_questioners: DietExchangeQuestioner[];
};
