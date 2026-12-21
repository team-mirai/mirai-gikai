"use server";

import { requireAdmin } from "@/features/auth/server/lib/auth-server";
import {
  invalidateWebCache,
  WEB_CACHE_TAGS,
} from "@/lib/utils/cache-invalidation";
import { getErrorMessage } from "@/lib/utils/get-error-message";
import {
  type DietQuestionSettingsInput,
  dietQuestionSettingsInputSchema,
} from "../../shared/types";
import { updateDietQuestionSettingsIfUnchanged } from "../repositories/diet-question-repository";

export async function saveDietQuestionSettings(
  billId: string,
  questionId: string,
  data: DietQuestionSettingsInput
): Promise<{ success: true } | { success: false; error: string }> {
  const parsed = dietQuestionSettingsInputSchema.safeParse(data);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "入力内容が不正です",
    };
  }

  try {
    await requireAdmin();
    const updated = await updateDietQuestionSettingsIfUnchanged(
      billId,
      questionId,
      parsed.data
    );
    if (!updated) {
      return {
        success: false,
        error:
          "この論点は開いた後に更新されています。ページを再読み込みしてやり直してください",
      };
    }
    // 公開サイトの議案記事に質疑を出すので、議案のキャッシュを捨てる
    await invalidateWebCache([WEB_CACHE_TAGS.BILLS]);
    return { success: true };
  } catch (error) {
    console.error("Error in saveDietQuestionSettings:", error);
    return {
      success: false,
      error: getErrorMessage(error, "予期しないエラーが発生しました"),
    };
  }
}
