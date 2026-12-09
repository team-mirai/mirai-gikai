import { unstable_cache } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { collectFeedStatusChanges } from "../../shared/utils/collect-feed-status-changes";
import { findPublishedBillStatusChanges } from "../repositories/bill-repository";
import { getBills } from "./get-bills";

/**
 * フィードに載せる審議状況の変化を、新しい順に `limit` 件まで取得する。
 * どの議案がフィードに載るかはフィードと同じく `getBills("normal")` で決める
 * （議案の一覧をキャッシュのキーに入れないよう、引数では受け取らない）。
 */
export const getFeedBillStatusChanges = unstable_cache(
  async (limit: number) =>
    collectFeedStatusChanges(
      await getBills("normal"),
      limit,
      findPublishedBillStatusChanges
    ),
  ["feed-bill-status-changes"],
  {
    revalidate: 600, // 10分（600秒）。議案一覧（getBills）と揃える
    tags: [CACHE_TAGS.BILLS],
  }
);
