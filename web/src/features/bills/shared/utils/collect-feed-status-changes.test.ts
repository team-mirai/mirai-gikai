import { describe, expect, it } from "vitest";
import type { FeedBill, FeedBillStatusChange } from "./bill-rss-feed";
import {
  collectFeedStatusChanges,
  FEED_STATUS_CHANGES_MAX_PAGES,
  FEED_STATUS_CHANGES_PAGE_SIZE,
  type FetchStatusChangesPage,
} from "./collect-feed-status-changes";

const publishedBill: FeedBill = {
  id: "bill-1",
  name: "正式名称の法律案",
  status: "enacted",
  originating_house: "HR",
  published_at: null,
  first_published_at: "2026-11-01T00:00:00Z",
  updated_at: "2026-11-01T00:00:00Z",
  tags: [],
};

function change(
  index: number,
  overrides: Partial<FeedBillStatusChange> = {}
): FeedBillStatusChange {
  return {
    id: `change-${index}`,
    bill_id: "bill-1",
    from_status: "introduced",
    to_status: "enacted",
    changed_at: "2026-11-20T00:00:00Z",
    ...overrides,
  };
}

/** 新しい順に並んだ変化を、ページ単位で返す取得関数。呼ばれたページも記録する */
function pagedSource(rows: FeedBillStatusChange[]) {
  const requested: number[] = [];
  const fetchPage: FetchStatusChangesPage = async ({ offset, limit }) => {
    requested.push(offset);
    return rows.slice(offset, offset + limit);
  };
  return { fetchPage, requested };
}

describe("collectFeedStatusChanges", () => {
  it("フィードに載らない変化を除いて、limit 件で打ち切る", async () => {
    const rows = [
      change(0, { bill_id: "unknown-bill" }),
      change(1),
      change(2, { changed_at: "2026-10-01T00:00:00Z" }),
      change(3),
      change(4),
    ];
    const { fetchPage } = pagedSource(rows);

    const collected = await collectFeedStatusChanges(
      [publishedBill],
      2,
      fetchPage
    );

    expect(collected.map((c) => c.id)).toEqual(["change-1", "change-3"]);
  });

  it("載らない変化で1ページが埋まっていても、次のページから集める", async () => {
    const rows = [
      ...Array.from({ length: FEED_STATUS_CHANGES_PAGE_SIZE }, (_, i) =>
        change(i, { bill_id: "unknown-bill" })
      ),
      change(FEED_STATUS_CHANGES_PAGE_SIZE),
    ];
    const { fetchPage, requested } = pagedSource(rows);

    const collected = await collectFeedStatusChanges(
      [publishedBill],
      50,
      fetchPage
    );

    expect(collected.map((c) => c.id)).toEqual([
      `change-${FEED_STATUS_CHANGES_PAGE_SIZE}`,
    ]);
    expect(requested).toEqual([0, FEED_STATUS_CHANGES_PAGE_SIZE]);
  });

  it("最後のページ（件数がページより少ない）まで読んだら止める", async () => {
    const { fetchPage, requested } = pagedSource([change(0)]);

    expect(
      await collectFeedStatusChanges([publishedBill], 50, fetchPage)
    ).toHaveLength(1);
    expect(requested).toEqual([0]);
  });

  it(`読むページは ${FEED_STATUS_CHANGES_MAX_PAGES} ページまで`, async () => {
    const rows = Array.from(
      {
        length:
          FEED_STATUS_CHANGES_PAGE_SIZE * (FEED_STATUS_CHANGES_MAX_PAGES + 1),
      },
      (_, i) => change(i, { bill_id: "unknown-bill" })
    );
    const { fetchPage, requested } = pagedSource(rows);

    expect(
      await collectFeedStatusChanges([publishedBill], 50, fetchPage)
    ).toEqual([]);
    expect(requested).toHaveLength(FEED_STATUS_CHANGES_MAX_PAGES);
  });
});
