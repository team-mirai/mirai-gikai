import {
  type FeedBill,
  type FeedBillStatusChange,
  isFeedStatusChange,
} from "./bill-rss-feed";

/** 1回に取る件数 */
export const FEED_STATUS_CHANGES_PAGE_SIZE = 100;
/** 取りに行くページ数の上限。フィードに載らない変化ばかりが続いても読み込みが際限なく続かないようにする */
export const FEED_STATUS_CHANGES_MAX_PAGES = 10;

/** 公開中の議案の審議状況の変化を、新しい順に `offset` 件目から `limit` 件返す */
export type FetchStatusChangesPage = (page: {
  offset: number;
  limit: number;
}) => Promise<FeedBillStatusChange[]>;

/**
 * フィードに載せる審議状況の変化を、新しい順に `limit` 件まで集める。
 *
 * フィードに載らない変化（公開前の変化・やさしい版の説明が無い議案の変化）を DB 側で
 * 除けないため、先に件数で切ると載せるべき変化が押し出される。載せられる変化が `limit`
 * 件たまるまでページを読み進める。
 */
export async function collectFeedStatusChanges(
  bills: FeedBill[],
  limit: number,
  fetchPage: FetchStatusChangesPage
): Promise<FeedBillStatusChange[]> {
  const billsById = new Map(bills.map((bill) => [bill.id, bill]));
  const collected: FeedBillStatusChange[] = [];

  for (let page = 0; page < FEED_STATUS_CHANGES_MAX_PAGES; page++) {
    const rows = await fetchPage({
      offset: page * FEED_STATUS_CHANGES_PAGE_SIZE,
      limit: FEED_STATUS_CHANGES_PAGE_SIZE,
    });
    for (const change of rows) {
      if (isFeedStatusChange(change, billsById.get(change.bill_id))) {
        collected.push(change);
        if (collected.length >= limit) return collected;
      }
    }
    if (rows.length < FEED_STATUS_CHANGES_PAGE_SIZE) break;
  }

  return collected;
}
