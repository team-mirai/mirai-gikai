import "server-only";

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  findDietQuestionsByBillId,
  publishDietQuestionsIfUnchanged,
  replaceDietQuestions,
  unpublishDietQuestions,
} from "@/features/diet-questions/server/repositories/diet-question-repository";
import {
  type DietExchange,
  type DietQuestionWithExchanges,
  dietQuestionInputSchema,
} from "@/features/diet-questions/shared/types";
import { invalidateBillsCache } from "../utils/invalidate-bills-cache";
import { jsonResult } from "../utils/json-result";

function toExchangeOutput(x: DietExchange) {
  return {
    displayOrder: x.display_order,
    house: x.house,
    meetingName: x.meeting_name,
    meetingDate: x.meeting_date,
    videoUrl: x.video_url,
    sourceUrl: x.source_url,
    questionerName: x.questioner_name,
    questionerParty: x.questioner_party,
    questionerImageUrl: x.questioner_image_url,
    questionSummary: x.question_summary,
    questionText: x.question_text,
    answererName: x.answerer_name,
    answererTitle: x.answerer_title,
    answererImageUrl: x.answerer_image_url,
    answerSummary: x.answer_summary,
    answerText: x.answer_text,
  };
}

function toQuestionOutput(q: DietQuestionWithExchanges) {
  return {
    displayOrder: q.display_order,
    question: q.question,
    answerSummary: q.answer_summary,
    normalHeadingTexts: q.normal_heading_texts,
    hardHeadingTexts: q.hard_heading_texts,
    isPublished: q.is_published,
    updatedAt: q.updated_at,
    exchanges: q.bill_diet_exchanges.map(toExchangeOutput),
  };
}

export function registerDietQuestionsTools(server: McpServer): void {
  server.registerTool(
    "get_bill_diet_questions",
    {
      title: "国会での質疑を取得",
      description:
        "指定議案について国会で問われた問題と、問題ごとの質問・答弁のやり取りを返す。questions は重要な順（displayOrder 1 が最も重要）、各問題の exchanges も表示順。未設定なら空配列。answerSummary は答弁のまとめ、normalHeadingTexts / hardHeadingTexts はやさしい版・くわしい版の記事で、この問題へのリンクを置く見出しの文言。isPublished は公開/非公開。updatedAt は問題のうち最も新しい更新日時（未設定なら null。update_bill_diet_questions_publish_status の expectedUpdatedAt に渡す）。",
      inputSchema: {
        billId: z.string().uuid(),
      },
    },
    async ({ billId }) => {
      const questions = await findDietQuestionsByBillId(billId);
      return jsonResult({
        billId,
        updatedAt: latestUpdatedAt(questions),
        questions: questions.map(toQuestionOutput),
      });
    }
  );

  server.registerTool(
    "replace_bill_diet_questions",
    {
      title: "国会での質疑を入れ替え",
      description:
        "指定議案の国会での質疑を、渡した内容にまるごと入れ替える（前の分はすべて消える）。questions は重要な順に並べ、各問題の exchanges も表示順に並べる（先頭の数件を吹き出しで見せる）。house は質疑のあった院（HR=衆議院 / HC=参議院）、meetingDate は YYYY-MM-DD。videoUrl は審議中継の該当箇所、sourceUrl は国会超速報の該当箇所、画像 URL は議員・答弁者の写真で、いずれも任意（入れる場合は http(s) の URL）。questionSummary / answerSummary は AI の要約、questionText / answerText は文字起こしの原文。answererTitle は役職（議員立法の提出者なら会派）。入れ替えた分は非公開になるので、確認後に update_bill_diet_questions_publish_status で公開する。",
      inputSchema: {
        billId: z.string().uuid(),
        questions: z.array(dietQuestionInputSchema).min(1),
      },
    },
    async ({ billId, questions }) => {
      await replaceDietQuestions(billId, questions);
      await invalidateBillsCache();
      return jsonResult({ ok: true, billId, count: questions.length });
    }
  );

  server.registerTool(
    "update_bill_diet_questions_publish_status",
    {
      title: "国会での質疑の公開状態を変更",
      description:
        "指定議案の国会での質疑を、問題すべてまとめて公開（isPublished=true）または非公開（false）にする。公開するときは、内容を確認した時点の get_bill_diet_questions の updatedAt を expectedUpdatedAt に渡す。それ以降に入れ替えや書き換えがあった場合は公開せず ok=false, reason=stale を返す。count は変えた問題の数。問題が1件もなければ ok=false, reason=not_found を返す。",
      inputSchema: {
        billId: z.string().uuid(),
        isPublished: z.boolean(),
        expectedUpdatedAt: z.string().datetime({ offset: true }).optional(),
      },
    },
    async ({ billId, isPublished, expectedUpdatedAt }) => {
      if (isPublished && !expectedUpdatedAt) {
        return jsonResult({
          ok: false,
          reason: "expected_updated_at_required",
        });
      }
      const count = isPublished
        ? await publishDietQuestionsIfUnchanged(billId, expectedUpdatedAt ?? "")
        : await unpublishDietQuestions(billId);
      if (count === 0) {
        const hasQuestions =
          (await findDietQuestionsByBillId(billId)).length > 0;
        return jsonResult({
          ok: false,
          reason: hasQuestions && isPublished ? "stale" : "not_found",
        });
      }
      await invalidateBillsCache();
      return jsonResult({ ok: true, billId, isPublished, count });
    }
  );
}

function latestUpdatedAt(questions: DietQuestionWithExchanges[]) {
  return questions.reduce<string | null>(
    (latest, q) =>
      latest === null || q.updated_at > latest ? q.updated_at : latest,
    null
  );
}
