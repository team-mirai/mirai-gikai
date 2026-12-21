import type { Database } from "@mirai-gikai/supabase";
import { z } from "zod";

export type DietQuestion =
  Database["public"]["Tables"]["bill_diet_questions"]["Row"];
export type DietExchange =
  Database["public"]["Tables"]["bill_diet_exchanges"]["Row"];
export type DietQuestionWithExchanges = DietQuestion & {
  bill_diet_exchanges: DietExchange[];
};

const requiredText = z.string().trim().min(1);
const optionalText = z.string().nullable().optional();
const urlPattern = /^https?:\/\/\S+$/;
const requiredUrl = z
  .string()
  .trim()
  .regex(urlPattern, "有効なURLを入力してください");
const optionalUrl = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || urlPattern.test(value),
    "有効なURLを入力してください"
  )
  .nullable()
  .optional();

export const dietExchangeInputSchema = z.object({
  house: z.enum(["HR", "HC"] as const),
  meetingName: requiredText,
  meetingDate: z.iso.date(),
  videoUrl: optionalUrl,
  sourceUrl: requiredUrl,
  questionerName: requiredText,
  questionerParty: optionalText,
  questionerImageUrl: optionalUrl,
  questionSummary: requiredText,
  questionText: requiredText,
  answererName: requiredText,
  answererTitle: optionalText,
  answererImageUrl: optionalUrl,
  answerSummary: requiredText,
  answerText: requiredText,
});

export const dietQuestionInputSchema = z
  .object({
    id: z.uuid().optional(),
    question: requiredText,
    answerSummary: requiredText,
    normalHeadingTexts: z.array(requiredText).default([]),
    hardHeadingTexts: z.array(requiredText).default([]),
    exchanges: z.array(dietExchangeInputSchema).default([]),
  })
  .refine((q) => q.id !== undefined || q.exchanges.length > 0, {
    message: "新しい問題にはやり取りが1件以上必要です",
    path: ["exchanges"],
  });

export type DietQuestionInput = z.infer<typeof dietQuestionInputSchema>;

export const dietQuestionSettingsInputSchema = z.object({
  normalHeadingTexts: z.array(requiredText),
  hardHeadingTexts: z.array(requiredText),
  isPublished: z.boolean(),
  expectedUpdatedAt: z.iso.datetime({ offset: true }),
});

export type DietQuestionSettingsInput = z.infer<
  typeof dietQuestionSettingsInputSchema
>;
