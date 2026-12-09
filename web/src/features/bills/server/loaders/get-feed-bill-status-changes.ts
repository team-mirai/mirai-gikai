import { unstable_cache } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import {
  type FeedBill,
  type FeedBillStatusChange,
  isFeedStatusChange,
} from "../../shared/utils/bill-rss-feed";
import { findPublishedBillStatusChanges } from "../repositories/bill-repository";
import { getBills } from "./get-bills";

/** 1回に取る件数 */
const PAGE_SIZE = 100;
/** 取りに行くページ数の上限。フィードに載らない変化ばかりが続いても読み込みが際限なく続かないようにする */
const MAX_PAGES = 10;

/**
 * フィードに載せる審議状況の変化を、新しい順に `limit` 件まで集める。
 *
 * フィードに載らない変化（公開前の変化・やさしい版の説明が無い議案の変化）を DB 側で
 * 除けないため、先に件数で切ると載せるべき変化が押し出される。載せられる変化が `limit`
 * 件たまるまでページを読み進める。
 */
async function collectFeedStatusChanges(
  bills: FeedBill[],
  limit: number
): Promise<FeedBillStatusChange[]> {
  const billsById = new Map(bills.map((bill) => [bill.id, bill]));
  const collected: FeedBillStatusChange[] = [];

  for (let page = 0; page < MAX_PAGES; page++) {
    const rows = await findPublishedBillStatusChanges({
      offset: page * PAGE_SIZE,
      limit: PAGE_SIZE,
    });
    for (const change of rows) {
      if (isFeedStatusChange(change, billsById.get(change.bill_id))) {
        collected.push(change);
        if (collected.length >= limit) return collected;
      }
    }
    if (rows.length < PAGE_SIZE) break;
  }

  return collected;
}

/**
 * フィードに載せる審議状況の変化を、新しい順に `limit` 件まで取得する。
 * どの議案がフィードに載るかはフィードと同じく `getBills("normal")` で決める
 * （議案の一覧をキャッシュのキーに入れないよう、引数では受け取らない）。
 */
export const getFeedBillStatusChanges = unstable_cache(
  async (limit: number) =>
    collectFeedStatusChanges(await getBills("normal"), limit),
  ["feed-bill-status-changes"],
  {
    revalidate: 600, // 10分（600秒）。議案一覧（getBills）と揃える
    tags: [CACHE_TAGS.BILLS],
  }
);
