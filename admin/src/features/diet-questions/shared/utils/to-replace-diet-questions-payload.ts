import { trimOrNull } from "@/lib/utils/normalize-string";
import type { DietQuestionInput } from "../types";

/**
 * MCP の入力を replace_bill_diet_questions に渡す JSON に変換する。
 * 任意項目は前後の空白を除き、空なら null にする。
 */
export function toReplaceDietQuestionsPayload(questions: DietQuestionInput[]) {
  return questions.map((q) => ({
    question: q.question,
    answer_summary: q.answerSummary,
    normal_heading_texts: q.normalHeadingTexts,
    hard_heading_texts: q.hardHeadingTexts,
    exchanges: q.exchanges.map((x) => ({
      house: x.house,
      meeting_name: x.meetingName,
      meeting_date: x.meetingDate,
      video_url: trimOrNull(x.videoUrl),
      source_url: trimOrNull(x.sourceUrl),
      questioner_name: x.questionerName,
      questioner_party: trimOrNull(x.questionerParty),
      questioner_image_url: trimOrNull(x.questionerImageUrl),
      question_summary: x.questionSummary,
      question_text: x.questionText,
      answerer_name: x.answererName,
      answerer_title: trimOrNull(x.answererTitle),
      answerer_image_url: trimOrNull(x.answererImageUrl),
      answer_summary: x.answerSummary,
      answer_text: x.answerText,
    })),
  }));
}
