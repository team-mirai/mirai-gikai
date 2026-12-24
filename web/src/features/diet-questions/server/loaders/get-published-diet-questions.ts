import "server-only";

import { unstable_cache } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import type { PublishedDietQuestion } from "../../shared/types";
import { pickShownExchanges } from "../../shared/utils/diet-question-utils";
import { findPublishedDietQuestionsByBillId } from "../repositories/diet-question-repository";

/**
 * 議案の公開済みの国会での質疑を取得する（議案詳細ページ用）
 */
export const getPublishedDietQuestions = unstable_cache(
  async (billId: string): Promise<PublishedDietQuestion[]> => {
    const rows = await findPublishedDietQuestionsByBillId(billId);
    return rows.map(({ exchanges, mirai_exchanges, ...rest }) => ({
      ...rest,
      exchanges: pickShownExchanges(exchanges, mirai_exchanges),
    }));
  },
  ["published-diet-questions"],
  {
    revalidate: 600, // 10分（600秒）
    tags: [CACHE_TAGS.BILLS],
  }
);
