import "server-only";

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { findBillIdById } from "@/features/bills-edit/server/repositories/bill-edit-repository";
import {
  countDietQuestionsByBillId,
  findDietQuestionsByBillId,
  publishDietQuestionsIfUnchanged,
  unpublishDietQuestions,
  upsertDietQuestions,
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
    id: q.id,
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
        "指定議案について国会で問われた問題と、問題ごとの質問・答弁のやり取りを返す。questions は重要な順（displayOrder 1 が最も重要）、各問題の exchanges も表示順。未設定なら空配列。id は問題の ID で、upsert_bill_diet_questions で既存の問題を指すときに渡す。sourceUrl は国会超速報の該当箇所で、同じ sourceUrl のやり取りは二度は足されない。answerSummary は答弁のまとめ、normalHeadingTexts / hardHeadingTexts はやさしい版・くわしい版の記事で、この問題へのリンクを置く見出しの文言。isPublished は公開/非公開。updatedAt は問題のうち最も新しい更新日時（未設定なら null。publish_bill_diet_questions の expectedUpdatedAt に渡す）。",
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
    "upsert_bill_diet_questions",
    {
      title: "国会での質疑を追加・更新",
      description:
        "指定議案の国会での質疑を、渡した並びに揃える。問題は消さない。questions には、その議案の既存の問題をすべて get_bill_diet_questions の id 付きで含め、新しい問題は id なしで加え、全体を重要な順に並べる（既存の問題が1つでも抜けていればエラーで何も変えない）。既存の問題は question / answerSummary / 見出しの文言 / 順位を上書きし、公開状態はそのまま残す（公開中なら書き換えた内容がすぐ公開サイトに出る）。新しい問題はすぐ公開サイトに出る。ただし unpublish_bill_diet_questions で議案ごと非公開にしている（既存の問題がすべて非公開の）ときは、新しい問題も非公開で入る。exchanges は問題の後ろに足すやり取りで、sourceUrl（国会超速報の該当箇所。必須）がその議案ですでに登録済みのものは飛ばす。既存の問題には exchanges を空で渡してよいが、新しい問題には未登録のやり取りが1件以上必要。house は質疑のあった院（HR=衆議院 / HC=参議院）、meetingName は会議名（例: 内閣委員会。院は house で表すので入れない）、meetingDate は YYYY-MM-DD。videoUrl は審議中継の該当箇所、画像 URL は議員・答弁者の写真で、いずれも任意（入れる場合は http(s) の URL）。questionSummary / answerSummary は AI の要約、questionText / answerText は文字起こしの原文。answererTitle は役職（議員立法の提出者なら会派）。足した問題・書き換えた問題・足したやり取り・飛ばしたやり取りの数を返す。議案がなければ ok=false, reason=not_found を返す。",
      inputSchema: {
        billId: z.string().uuid(),
        questions: z.array(dietQuestionInputSchema).min(1),
      },
    },
    async ({ billId, questions }) => {
      if ((await findBillIdById(billId)) === null) {
        return jsonResult({ ok: false, reason: "not_found" });
      }
      const result = await upsertDietQuestions(billId, questions);
      await invalidateBillsCache();
      return jsonResult({
        ok: true,
        billId,
        insertedQuestions: result.inserted_questions,
        updatedQuestions: result.updated_questions,
        insertedExchanges: result.inserted_exchanges,
        skippedExchanges: result.skipped_exchanges,
      });
    }
  );

  server.registerTool(
    "publish_bill_diet_questions",
    {
      title: "国会での質疑を公開",
      description:
        "指定議案の非公開の国会での質疑を、問題すべてまとめて公開する。unpublish_bill_diet_questions で外した質疑を戻すときに使う。expectedUpdatedAt には内容を確認した時点の get_bill_diet_questions の updatedAt を渡し、それ以降に upsert_bill_diet_questions で書き換えがあった場合は公開せず ok=false, reason=stale を返す。reason は not_found（未設定）/ already_published（公開済み）/ stale のいずれか。",
      inputSchema: {
        billId: z.string().uuid(),
        expectedUpdatedAt: z.string().datetime({ offset: true }),
      },
    },
    async ({ billId, expectedUpdatedAt }) => {
      const count = await publishDietQuestionsIfUnchanged(
        billId,
        expectedUpdatedAt
      );
      if (count === 0) {
        const { total, published } = await countDietQuestionsByBillId(billId);
        const reason =
          total === 0
            ? "not_found"
            : published === total
              ? "already_published"
              : "stale";
        return jsonResult({ ok: false, reason });
      }
      await invalidateBillsCache();
      return jsonResult({ ok: true, billId, count });
    }
  );

  server.registerTool(
    "unpublish_bill_diet_questions",
    {
      title: "国会での質疑を非公開",
      description:
        "指定議案の公開中の国会での質疑を、問題すべてまとめて非公開にする。誤りが見つかったときなどに公開サイトから外すために使う。公開中の問題がなければ ok=false, reason=not_found を返す。",
      inputSchema: {
        billId: z.string().uuid(),
      },
    },
    async ({ billId }) => {
      const count = await unpublishDietQuestions(billId);
      if (count === 0) {
        return jsonResult({ ok: false, reason: "not_found" });
      }
      await invalidateBillsCache();
      return jsonResult({ ok: true, billId, count });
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
