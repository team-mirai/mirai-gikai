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
const optionalUrl = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || /^https?:\/\/\S+$/.test(value),
    "有効なURLを入力してください"
  )
  .nullable()
  .optional();

export const dietExchangeInputSchema = z.object({
  house: z.enum(["HR", "HC"] as const),
  meetingName: requiredText,
  meetingDate: z.iso.date(),
  videoUrl: optionalUrl,
  sourceUrl: optionalUrl,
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

export const dietQuestionInputSchema = z.object({
  question: requiredText,
  answerSummary: requiredText,
  normalHeadingTexts: z.array(requiredText).default([]),
  hardHeadingTexts: z.array(requiredText).default([]),
  exchanges: z.array(dietExchangeInputSchema).min(1),
});

export type DietExchangeInput = z.infer<typeof dietExchangeInputSchema>;
export type DietQuestionInput = z.infer<typeof dietQuestionInputSchema>;
