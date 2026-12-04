"use server";

import { z } from "zod";
import { requireAdmin } from "@/features/auth/server/lib/auth-server";
import { getErrorMessage } from "@/lib/utils/get-error-message";
import { suggestBreakingNewsTitleLineBreaks } from "../services/suggest-breaking-news-title-line-breaks";

// 画像に入るのは3行で60文字ほど。LLM に長すぎる入力を送らないための上限
const TITLE_MAX_LENGTH = 200;

const schema = z.object({
  title: z
    .string()
    .trim()
    .min(1, { message: "タイトルを入力してください" })
    .max(TITLE_MAX_LENGTH, { message: "タイトルが長すぎます" }),
});

export async function suggestBreakingNewsTitleLineBreaksAction(
  params: z.input<typeof schema>
): Promise<{ title: string } | { error: string }> {
  try {
    await requireAdmin();
    const parsed = schema.safeParse(params);
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "入力が不正です" };
    }
    const title = await suggestBreakingNewsTitleLineBreaks(parsed.data.title);
    if (!title) {
      return {
        error:
          "画像に収まる改行案を作れませんでした。タイトルを短くするか、手で改行してください",
      };
    }
    return { title };
  } catch (error) {
    console.error("[BreakingNewsTitleLineBreak] Failed:", error);
    return { error: getErrorMessage(error, "改行案の作成に失敗しました") };
  }
}
