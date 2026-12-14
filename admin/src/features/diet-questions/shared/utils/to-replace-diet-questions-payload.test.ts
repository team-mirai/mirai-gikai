import { describe, expect, it } from "vitest";
import type { DietQuestionInput } from "../types";
import { toReplaceDietQuestionsPayload } from "./to-replace-diet-questions-payload";

const exchange = {
  house: "HR" as const,
  meetingName: "衆議院 内閣委員会",
  meetingDate: "2026-11-20",
  videoUrl: " https://example.com/video ",
  sourceUrl: "",
  questionerName: "議員1",
  questionerParty: " ",
  questionerImageUrl: null,
  questionSummary: "質問の要約",
  questionText: "質問の原文",
  answererName: "答弁者",
  answererTitle: "国家公安委員長",
  answerSummary: "答弁の要約",
  answerText: "答弁の原文",
};

describe("toReplaceDietQuestionsPayload", () => {
  it("列名に直し、任意項目は前後の空白を除いて空なら null にする", () => {
    const input: DietQuestionInput[] = [
      {
        question: "問題",
        answerSummary: "答弁のまとめ",
        normalHeadingTexts: ["見出し"],
        hardHeadingTexts: [],
        exchanges: [exchange],
      },
    ];

    expect(toReplaceDietQuestionsPayload(input)).toEqual([
      {
        question: "問題",
        answer_summary: "答弁のまとめ",
        normal_heading_texts: ["見出し"],
        hard_heading_texts: [],
        exchanges: [
          {
            house: "HR",
            meeting_name: "衆議院 内閣委員会",
            meeting_date: "2026-11-20",
            video_url: "https://example.com/video",
            source_url: null,
            questioner_name: "議員1",
            questioner_party: null,
            questioner_image_url: null,
            question_summary: "質問の要約",
            question_text: "質問の原文",
            answerer_name: "答弁者",
            answerer_title: "国家公安委員長",
            answerer_image_url: null,
            answer_summary: "答弁の要約",
            answer_text: "答弁の原文",
          },
        ],
      },
    ]);
  });
});
