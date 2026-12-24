import "server-only";

import { requireAdmin } from "@/features/auth/server/lib/auth-server";
import { getBillById } from "@/features/bills-edit/server/loaders/get-bill-by-id";
import { findBillContentsByBillId } from "@/features/bills-edit/server/repositories/bill-edit-repository";
import type { DifficultyLevel } from "@/features/bills-edit/shared/types/bill-contents";
import { extractArticleHeadings } from "../../shared/utils/article-headings";
import { findDietQuestionsByBillId } from "../repositories/diet-question-repository";

/**
 * 国会での質疑の管理ページに出す、議案名・記事の見出し・問題を返す。議案がなければ null。
 */
export async function getDietQuestionsPageData(billId: string) {
  await requireAdmin();

  const bill = await getBillById(billId);
  if (!bill) {
    return null;
  }
  const [contents, questions] = await Promise.all([
    findBillContentsByBillId(billId),
    findDietQuestionsByBillId(billId),
  ]);

  const headingsOf = (level: DifficultyLevel) =>
    extractArticleHeadings(
      contents.find((c) => c.difficulty_level === level)?.content ?? ""
    );

  return {
    billName: bill.name,
    headings: { normal: headingsOf("normal"), hard: headingsOf("hard") },
    questions,
  };
}
