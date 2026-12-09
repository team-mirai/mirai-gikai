import {
  adminClient,
  cleanupTestBill,
  cleanupTestDietSession,
  cleanupTestTag,
  createTestBill,
  createTestBillContent,
  createTestBillTag,
  createTestDietSession,
  createTestMiraiStance,
  createTestPreviewToken,
  createTestTag,
} from "@test-utils/utils";
import { afterEach, describe, expect, it } from "vitest";
import {
  countPublishedBillsByDietSession,
  findBillById,
  findBillContentByDifficulty,
  findBillsWithPublicInterview,
  findComingSoonBills,
  findFeaturedBillsWithContents,
  findFeaturedTags,
  findMiraiStanceByBillId,
  findPreviewToken,
  findPreviousSessionBills,
  findPublishedBillById,
  findPublishedBillStatusChanges,
  findPublishedBillsByDietSession,
  findPublishedBillsByTag,
  findPublishedBillsForSuggest,
  findPublishedBillsWithContents,
  findTagsByBillId,
  findTagsByBillIds,
  findVideosByBillId,
} from "./bill-repository";

describe("bill-repository 統合テスト", () => {
  const billIds: string[] = [];
  const tagIds: string[] = [];
  const dietSessionIds: string[] = [];

  afterEach(async () => {
    for (const billId of billIds) {
      await cleanupTestBill(billId);
    }
    billIds.length = 0;
    for (const tagId of tagIds) {
      await cleanupTestTag(tagId);
    }
    tagIds.length = 0;
    for (const sessionId of dietSessionIds) {
      await cleanupTestDietSession(sessionId);
    }
    dietSessionIds.length = 0;
  });

  // ============================================================
  // findPublishedBillsWithContents
  // ============================================================

  describe("findPublishedBillsWithContents", () => {
    it("公開済み議案を難易度コンテンツ付きで取得できる", async () => {
      const bill = await createTestBill({
        publish_status: "published",
        submitted_date: new Date().toISOString(),
      });
      billIds.push(bill.id);
      await createTestBillContent(bill.id, {
        difficulty_level: "normal",
        title: "テストタイトル",
      });

      const result = await findPublishedBillsWithContents("normal");

      const found = result.find((b) => b.id === bill.id);
      expect(found).toBeDefined();
      expect(found?.bill_contents).toHaveLength(1);
      expect(found?.bill_contents[0].title).toBe("テストタイトル");
      expect(found?.bill_contents[0].difficulty_level).toBe("normal");
    });

    it("下書き議案は含まれない", async () => {
      const bill = await createTestBill({ publish_status: "draft" });
      billIds.push(bill.id);
      await createTestBillContent(bill.id, { difficulty_level: "normal" });

      const result = await findPublishedBillsWithContents("normal");

      const found = result.find((b) => b.id === bill.id);
      expect(found).toBeUndefined();
    });

    it("指定した難易度のコンテンツがない議案は含まれない", async () => {
      const bill = await createTestBill({
        publish_status: "published",
        submitted_date: new Date().toISOString(),
      });
      billIds.push(bill.id);
      await createTestBillContent(bill.id, { difficulty_level: "hard" });

      const result = await findPublishedBillsWithContents("normal");

      const found = result.find((b) => b.id === bill.id);
      expect(found).toBeUndefined();
    });
  });

  // ============================================================
  // findPublishedBillById
  // ============================================================

  describe("findPublishedBillById", () => {
    it("公開済み議案を取得できる", async () => {
      const bill = await createTestBill({
        publish_status: "published",
        name: "公開テスト議案",
      });
      billIds.push(bill.id);

      const result = await findPublishedBillById(bill.id);

      expect(result).not.toBeNull();
      expect(result?.name).toBe("公開テスト議案");
    });

    it("下書き議案は取得できない", async () => {
      const bill = await createTestBill({ publish_status: "draft" });
      billIds.push(bill.id);

      const result = await findPublishedBillById(bill.id);

      expect(result).toBeNull();
    });

    it("存在しないIDではnullを返す", async () => {
      const result = await findPublishedBillById(
        "00000000-0000-0000-0000-000000000000"
      );

      expect(result).toBeNull();
    });
  });

  // ============================================================
  // findBillById
  // ============================================================

  describe("findBillById", () => {
    it("ステータス問わず議案を取得できる", async () => {
      const bill = await createTestBill({
        publish_status: "draft",
        name: "管理者用テスト議案",
      });
      billIds.push(bill.id);

      const result = await findBillById(bill.id);

      expect(result).not.toBeNull();
      expect(result?.name).toBe("管理者用テスト議案");
    });

    it("存在しないIDではnullを返す", async () => {
      const result = await findBillById("00000000-0000-0000-0000-000000000000");

      expect(result).toBeNull();
    });
  });

  // ============================================================
  // findMiraiStanceByBillId
  // ============================================================

  describe("findMiraiStanceByBillId", () => {
    it("議案のmirai_stanceを取得できる", async () => {
      const bill = await createTestBill();
      billIds.push(bill.id);
      await createTestMiraiStance(bill.id, {
        type: "for",
        comment: "賛成コメント",
      });

      const result = await findMiraiStanceByBillId(bill.id);

      expect(result).not.toBeNull();
      expect(result?.type).toBe("for");
      expect(result?.comment).toBe("賛成コメント");
    });

    it("stanceが存在しない場合はnullを返す", async () => {
      const bill = await createTestBill();
      billIds.push(bill.id);

      const result = await findMiraiStanceByBillId(bill.id);

      expect(result).toBeNull();
    });
  });

  // ============================================================
  // findTagsByBillId
  // ============================================================

  describe("findVideosByBillId", () => {
    it("議案の動画を種類付きで取得できる", async () => {
      const bill = await createTestBill();
      billIds.push(bill.id);
      await adminClient.from("bill_videos").insert({
        bill_id: bill.id,
        kind: "caucus",
        youtube_video_id: "AAAAAAAAAAA",
        title: "議員団MTG",
      });

      const result = await findVideosByBillId(bill.id);

      expect(result).toEqual([
        {
          id: expect.any(String),
          kind: "caucus",
          youtube_video_id: "AAAAAAAAAAA",
          title: "議員団MTG",
        },
      ]);
    });

    it("動画が無い議案では空配列を返す", async () => {
      const bill = await createTestBill();
      billIds.push(bill.id);

      expect(await findVideosByBillId(bill.id)).toEqual([]);
    });
  });

  describe("findTagsByBillId", () => {
    it("議案のタグを取得できる", async () => {
      const bill = await createTestBill();
      billIds.push(bill.id);
      const tag = await createTestTag({ label: "テストタグ用ラベル" });
      tagIds.push(tag.id);
      await createTestBillTag(bill.id, tag.id);

      const result = await findTagsByBillId(bill.id);

      expect(result).not.toBeNull();
      expect(result).toHaveLength(1);
      expect(result?.[0].tags).toEqual(
        expect.objectContaining({
          id: tag.id,
          label: "テストタグ用ラベル",
        })
      );
    });

    it("タグが存在しない場合は空配列を返す", async () => {
      const bill = await createTestBill();
      billIds.push(bill.id);

      const result = await findTagsByBillId(bill.id);

      expect(result).toEqual([]);
    });
  });

  // ============================================================
  // findBillContentByDifficulty
  // ============================================================

  describe("findBillContentByDifficulty", () => {
    it("指定した難易度の議案コンテンツを取得できる", async () => {
      const bill = await createTestBill();
      billIds.push(bill.id);
      await createTestBillContent(bill.id, {
        difficulty_level: "normal",
        title: "ふつうタイトル",
      });
      await createTestBillContent(bill.id, {
        difficulty_level: "hard",
        title: "むずかしいタイトル",
      });

      const result = await findBillContentByDifficulty(bill.id, "normal");

      expect(result).not.toBeNull();
      expect(result?.title).toBe("ふつうタイトル");
      expect(result?.difficulty_level).toBe("normal");
    });

    it("該当する難易度がない場合はnullを返す", async () => {
      const bill = await createTestBill();
      billIds.push(bill.id);
      await createTestBillContent(bill.id, { difficulty_level: "normal" });

      const result = await findBillContentByDifficulty(bill.id, "hard");

      expect(result).toBeNull();
    });
  });

  // ============================================================
  // findTagsByBillIds
  // ============================================================

  describe("findTagsByBillIds", () => {
    it("複数の議案のタグを一括取得してグループ化できる", async () => {
      const bill1 = await createTestBill();
      const bill2 = await createTestBill();
      billIds.push(bill1.id, bill2.id);

      const tag1 = await createTestTag({ label: "タグA-一括取得テスト" });
      const tag2 = await createTestTag({ label: "タグB-一括取得テスト" });
      tagIds.push(tag1.id, tag2.id);

      await createTestBillTag(bill1.id, tag1.id);
      await createTestBillTag(bill1.id, tag2.id);
      await createTestBillTag(bill2.id, tag1.id);

      const result = await findTagsByBillIds([bill1.id, bill2.id]);

      expect(result.get(bill1.id)).toHaveLength(2);
      expect(result.get(bill2.id)).toHaveLength(1);
    });

    it("空配列を渡した場合は空のMapを返す", async () => {
      const result = await findTagsByBillIds([]);

      expect(result.size).toBe(0);
    });
  });

  // ============================================================
  // findPublishedBillsByDietSession
  // ============================================================

  describe("findPublishedBillsByDietSession", () => {
    it("国会会期IDに紐づく公開済み議案を取得できる", async () => {
      const session = await createTestDietSession();
      dietSessionIds.push(session.id);

      const bill = await createTestBill({
        publish_status: "published",
        diet_session_id: session.id,
        submitted_date: new Date().toISOString(),
      });
      billIds.push(bill.id);
      await createTestBillContent(bill.id, { difficulty_level: "normal" });

      const result = await findPublishedBillsByDietSession(
        session.id,
        "normal"
      );

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(bill.id);
      expect(result[0].bill_contents).toHaveLength(1);
    });

    it("別の会期の議案は含まれない", async () => {
      const session1 = await createTestDietSession({
        slug: `session1-${Date.now()}`,
      });
      const session2 = await createTestDietSession({
        slug: `session2-${Date.now()}`,
      });
      dietSessionIds.push(session1.id, session2.id);

      const bill = await createTestBill({
        publish_status: "published",
        diet_session_id: session1.id,
        submitted_date: new Date().toISOString(),
      });
      billIds.push(bill.id);
      await createTestBillContent(bill.id, { difficulty_level: "normal" });

      const result = await findPublishedBillsByDietSession(
        session2.id,
        "normal"
      );

      expect(result).toHaveLength(0);
    });
  });

  // ============================================================
  // findPreviousSessionBills
  // ============================================================

  describe("findPreviousSessionBills", () => {
    it("前回の国会会期の公開済み議案を件数制限ありで取得できる", async () => {
      const session = await createTestDietSession();
      dietSessionIds.push(session.id);

      const bill1 = await createTestBill({
        publish_status: "published",
        diet_session_id: session.id,
        submitted_date: new Date(Date.now() - 1000).toISOString(),
      });
      const bill2 = await createTestBill({
        publish_status: "published",
        diet_session_id: session.id,
        submitted_date: new Date().toISOString(),
      });
      billIds.push(bill1.id, bill2.id);
      await createTestBillContent(bill1.id, { difficulty_level: "normal" });
      await createTestBillContent(bill2.id, { difficulty_level: "normal" });

      const result = await findPreviousSessionBills(session.id, "normal", 1);

      expect(result).toHaveLength(1);
    });

    it("公開済み議案がない場合は空配列を返す", async () => {
      const session = await createTestDietSession();
      dietSessionIds.push(session.id);

      const result = await findPreviousSessionBills(session.id, "normal", 10);

      expect(result).toEqual([]);
    });
  });

  // ============================================================
  // countPublishedBillsByDietSession
  // ============================================================

  describe("countPublishedBillsByDietSession", () => {
    it("公開済み議案数を正しくカウントできる", async () => {
      const session = await createTestDietSession();
      dietSessionIds.push(session.id);

      const bill1 = await createTestBill({
        publish_status: "published",
        diet_session_id: session.id,
        submitted_date: new Date().toISOString(),
      });
      const bill2 = await createTestBill({
        publish_status: "published",
        diet_session_id: session.id,
        submitted_date: new Date().toISOString(),
      });
      const draftBill = await createTestBill({
        publish_status: "draft",
        diet_session_id: session.id,
      });
      billIds.push(bill1.id, bill2.id, draftBill.id);
      await createTestBillContent(bill1.id, { difficulty_level: "normal" });
      await createTestBillContent(bill2.id, { difficulty_level: "normal" });
      await createTestBillContent(draftBill.id, { difficulty_level: "normal" });

      const count = await countPublishedBillsByDietSession(
        session.id,
        "normal"
      );

      expect(count).toBe(2);
    });

    it("該当する議案がない場合は0を返す", async () => {
      const session = await createTestDietSession();
      dietSessionIds.push(session.id);

      const count = await countPublishedBillsByDietSession(
        session.id,
        "normal"
      );

      expect(count).toBe(0);
    });
  });

  // ============================================================
  // findFeaturedTags
  // ============================================================

  describe("findFeaturedTags", () => {
    it("featured_priorityが設定されているタグを取得できる", async () => {
      const tag = await createTestTag({
        label: `featured-tag-${Date.now()}`,
        featured_priority: 1,
      });
      tagIds.push(tag.id);

      const result = await findFeaturedTags();

      expect(result).not.toBeNull();
      const found = result?.find((t) => t.id === tag.id);
      expect(found).toBeDefined();
      expect(found?.featured_priority).toBe(1);
    });

    it("featured_priorityがnullのタグは含まれない", async () => {
      const tag = await createTestTag({
        label: `non-featured-tag-${Date.now()}`,
      });
      tagIds.push(tag.id);

      const result = await findFeaturedTags();

      expect(result).not.toBeNull();
      const found = result?.find((t) => t.id === tag.id);
      expect(found).toBeUndefined();
    });

    // 同一優先度で順序が不定だと、カテゴリタブの並びがデプロイごとに変わる。
    it("同じ優先度のタグはlabel昇順で返る", async () => {
      const suffix = Date.now();
      const second = await createTestTag({
        label: `zz-same-priority-${suffix}`,
        featured_priority: 9,
      });
      tagIds.push(second.id);
      const first = await createTestTag({
        label: `aa-same-priority-${suffix}`,
        featured_priority: 9,
      });
      tagIds.push(first.id);

      const result = await findFeaturedTags();

      expect(result).not.toBeNull();
      const ids = (result ?? []).map((t) => t.id);

      expect(ids.indexOf(first.id)).toBeLessThan(ids.indexOf(second.id));
    });
  });

  // ============================================================
  // findPublishedBillsForSuggest
  // ============================================================

  describe("findPublishedBillsForSuggest", () => {
    it("公開済み議案の名称・タイトル・タグ名を取得できる", async () => {
      const bill = await createTestBill({ publish_status: "published" });
      billIds.push(bill.id);
      await createTestBillContent(bill.id, {
        difficulty_level: "normal",
        title: "やさしいタイトル",
      });
      const tag = await createTestTag({ label: `suggest-tag-${Date.now()}` });
      tagIds.push(tag.id);
      await createTestBillTag(bill.id, tag.id);

      const result = await findPublishedBillsForSuggest("normal");

      const found = result.find((row) => row.id === bill.id);
      expect(found).toBeDefined();
      expect(found?.name).toBe(bill.name);
      expect(found?.bill_contents[0]?.title).toBe("やさしいタイトル");
      expect(found?.bills_tags.map((link) => link.tags?.label)).toContain(
        tag.label
      );
    });

    it("下書きの議案は含まれない", async () => {
      const bill = await createTestBill({ publish_status: "draft" });
      billIds.push(bill.id);
      await createTestBillContent(bill.id, { difficulty_level: "normal" });

      const result = await findPublishedBillsForSuggest("normal");

      expect(result.find((row) => row.id === bill.id)).toBeUndefined();
    });

    // 候補は上位数件で打ち切るため、難易度違いが混ざると候補の中身が変わる。
    it("指定した難易度のコンテンツが無い議案は含まれない", async () => {
      const bill = await createTestBill({ publish_status: "published" });
      billIds.push(bill.id);
      await createTestBillContent(bill.id, { difficulty_level: "hard" });

      const result = await findPublishedBillsForSuggest("normal");

      expect(result.find((row) => row.id === bill.id)).toBeUndefined();
    });
  });

  // ============================================================
  // findPublishedBillsByTag
  // ============================================================

  describe("findPublishedBillsByTag", () => {
    it("特定タグに紐づく公開済み議案を取得できる", async () => {
      const session = await createTestDietSession();
      dietSessionIds.push(session.id);

      const bill = await createTestBill({
        publish_status: "published",
        diet_session_id: session.id,
        submitted_date: new Date().toISOString(),
      });
      billIds.push(bill.id);
      await createTestBillContent(bill.id, { difficulty_level: "normal" });
      const tag = await createTestTag({ label: `tag-by-tag-${Date.now()}` });
      tagIds.push(tag.id);
      await createTestBillTag(bill.id, tag.id);

      const result = await findPublishedBillsByTag(
        tag.id,
        "normal",
        session.id
      );

      expect(result).not.toBeNull();
      expect(result?.length).toBeGreaterThanOrEqual(1);
      const found = result?.find((r) => r.bill_id === bill.id);
      expect(found).toBeDefined();
    });

    it("dietSessionIdがnullの場合は全会期から取得できる", async () => {
      const bill = await createTestBill({
        publish_status: "published",
        submitted_date: new Date().toISOString(),
      });
      billIds.push(bill.id);
      await createTestBillContent(bill.id, { difficulty_level: "normal" });
      const tag = await createTestTag({
        label: `tag-no-session-${Date.now()}`,
      });
      tagIds.push(tag.id);
      await createTestBillTag(bill.id, tag.id);

      const result = await findPublishedBillsByTag(tag.id, "normal", null);

      expect(result).not.toBeNull();
      const found = result?.find((r) => r.bill_id === bill.id);
      expect(found).toBeDefined();
    });
  });

  // ============================================================
  // findFeaturedBillsWithContents
  // ============================================================

  describe("findFeaturedBillsWithContents", () => {
    it("注目の議案を取得できる", async () => {
      const session = await createTestDietSession();
      dietSessionIds.push(session.id);

      const bill = await createTestBill({
        publish_status: "published",
        is_featured: true,
        diet_session_id: session.id,
        submitted_date: new Date().toISOString(),
      });
      billIds.push(bill.id);
      await createTestBillContent(bill.id, {
        difficulty_level: "normal",
        title: "注目議案タイトル",
      });

      const result = await findFeaturedBillsWithContents("normal", session.id);

      const found = result.find((b) => b.id === bill.id);
      expect(found).toBeDefined();
      expect(found?.is_featured).toBe(true);
      expect(found?.bill_contents).toHaveLength(1);
      expect(found?.bill_contents[0].title).toBe("注目議案タイトル");
    });

    it("is_featured=falseの議案は含まれない", async () => {
      const bill = await createTestBill({
        publish_status: "published",
        is_featured: false,
        submitted_date: new Date().toISOString(),
      });
      billIds.push(bill.id);
      await createTestBillContent(bill.id, { difficulty_level: "normal" });

      const result = await findFeaturedBillsWithContents("normal", null);

      const found = result.find((b) => b.id === bill.id);
      expect(found).toBeUndefined();
    });

    it("dietSessionIdがnullの場合は全会期から取得できる", async () => {
      const bill = await createTestBill({
        publish_status: "published",
        is_featured: true,
        submitted_date: new Date().toISOString(),
      });
      billIds.push(bill.id);
      await createTestBillContent(bill.id, { difficulty_level: "normal" });

      const result = await findFeaturedBillsWithContents("normal", null);

      const found = result.find((b) => b.id === bill.id);
      expect(found).toBeDefined();
    });
  });

  // ============================================================
  // findBillsWithPublicInterview
  // ============================================================

  /**
   * 受付中の判定・重複しない inner join・並びはすべてDB側にあるので、
   * アプリ層のユニットテストでは検証できない。
   */
  describe("findBillsWithPublicInterview", () => {
    async function createInterviewConfig(
      billId: string,
      status: "public" | "closed"
    ) {
      const { error } = await adminClient.from("interview_configs").insert({
        bill_id: billId,
        status,
        name: `テスト設定 ${Date.now()}-${Math.random()}`,
      });
      if (error) {
        throw new Error(`interview_config 作成失敗: ${error.message}`);
      }
    }

    /** 受付中の公開済み議案を1件用意する。 */
    async function createInterviewOpenBill(
      billOverrides: Parameters<typeof createTestBill>[0] = {},
      contentOverrides: Parameters<typeof createTestBillContent>[1] = {}
    ) {
      const bill = await createTestBill({
        publish_status: "published",
        ...billOverrides,
      });
      billIds.push(bill.id);
      await createTestBillContent(bill.id, {
        difficulty_level: "normal",
        ...contentOverrides,
      });
      await createInterviewConfig(bill.id, "public");
      return bill;
    }

    it("status=publicの設定を持つ公開済み議案を取得できる", async () => {
      const bill = await createInterviewOpenBill({}, { title: "受付中の議案" });

      const result = await findBillsWithPublicInterview("normal");

      const found = result.find((b) => b.id === bill.id);
      expect(found).toBeDefined();
      expect(found?.bill_contents[0].title).toBe("受付中の議案");
    });

    it("status=closedの設定しか無い議案は含まれない", async () => {
      const bill = await createTestBill({ publish_status: "published" });
      billIds.push(bill.id);
      await createTestBillContent(bill.id, { difficulty_level: "normal" });
      await createInterviewConfig(bill.id, "closed");

      const result = await findBillsWithPublicInterview("normal");

      expect(result.find((b) => b.id === bill.id)).toBeUndefined();
    });

    it("設定が無い議案は含まれない", async () => {
      const bill = await createTestBill({ publish_status: "published" });
      billIds.push(bill.id);
      await createTestBillContent(bill.id, { difficulty_level: "normal" });

      const result = await findBillsWithPublicInterview("normal");

      expect(result.find((b) => b.id === bill.id)).toBeUndefined();
    });

    it("未公開の議案は受付中でも含まれない", async () => {
      const bill = await createInterviewOpenBill({ publish_status: "draft" });

      const result = await findBillsWithPublicInterview("normal");

      expect(result.find((b) => b.id === bill.id)).toBeUndefined();
    });

    // public は1議案1件までなので、inner join でも行が増えない。
    it("closedの設定が併存しても議案の行が重複しない", async () => {
      const bill = await createInterviewOpenBill();
      await createInterviewConfig(bill.id, "closed");
      await createInterviewConfig(bill.id, "closed");

      const result = await findBillsWithPublicInterview("normal");

      expect(result.filter((b) => b.id === bill.id)).toHaveLength(1);
      const found = result.find((b) => b.id === bill.id);
      expect(found?.interview_configs).toHaveLength(1);
    });

    it("指定した難易度のbill_contentsだけが付く", async () => {
      const bill = await createInterviewOpenBill({}, { title: "やさしい版" });
      await createTestBillContent(bill.id, {
        difficulty_level: "hard",
        title: "むずかしい版",
      });

      const result = await findBillsWithPublicInterview("hard");

      const found = result.find((b) => b.id === bill.id);
      expect(found?.bill_contents).toHaveLength(1);
      expect(found?.bill_contents[0].title).toBe("むずかしい版");
    });

    it("該当難易度のbill_contentsが無ければ含まれない", async () => {
      const bill = await createInterviewOpenBill();

      const result = await findBillsWithPublicInterview("hard");

      expect(result.find((b) => b.id === bill.id)).toBeUndefined();
    });

    // 会期で絞らないのが仕様。閉会中でも受付中なら案内する。
    it("非アクティブな会期の議案も含まれる", async () => {
      const session = await createTestDietSession({ is_active: false });
      dietSessionIds.push(session.id);
      const bill = await createInterviewOpenBill({
        diet_session_id: session.id,
      });

      const result = await findBillsWithPublicInterview("normal");

      expect(result.find((b) => b.id === bill.id)).toBeDefined();
    });

    // カードはタイトルと要約しか使わないので、数KBの本文はキャッシュに載せない。
    it("解説本文（content）は取得しない", async () => {
      const bill = await createInterviewOpenBill();

      const result = await findBillsWithPublicInterview("normal");

      const content = result.find((b) => b.id === bill.id)?.bill_contents[0];
      expect(content).not.toHaveProperty("content");
      expect(content?.title).toBeTruthy();
      expect(content?.summary).toBeTruthy();
    });

    it("タグを同時に取得できる", async () => {
      const tag = await createTestTag();
      tagIds.push(tag.id);
      const bill = await createInterviewOpenBill();
      await createTestBillTag(bill.id, tag.id);

      const result = await findBillsWithPublicInterview("normal");

      const found = result.find((b) => b.id === bill.id);
      expect(found?.bills_tags.map((link) => link.tags?.label)).toEqual([
        tag.label,
      ]);
    });

    it("submitted_dateの降順で返り、nullは末尾に並ぶ", async () => {
      const older = await createInterviewOpenBill({
        submitted_date: "2025-01-10",
      });
      const newer = await createInterviewOpenBill({
        submitted_date: "2025-03-20",
      });
      const undated = await createInterviewOpenBill();

      const result = await findBillsWithPublicInterview("normal");

      const ordered = result
        .map((b) => b.id)
        .filter((id) => [older.id, newer.id, undated.id].includes(id));
      expect(ordered).toEqual([newer.id, older.id, undated.id]);
    });
  });

  // ============================================================
  // findComingSoonBills
  // ============================================================

  describe("findComingSoonBills", () => {
    it("coming_soon議案を取得できる", async () => {
      const session = await createTestDietSession();
      dietSessionIds.push(session.id);

      const bill = await createTestBill({
        publish_status: "coming_soon",
        diet_session_id: session.id,
        name: "近日公開テスト議案",
      });
      billIds.push(bill.id);
      await createTestBillContent(bill.id, {
        difficulty_level: "normal",
        title: "近日公開タイトル",
      });

      const result = await findComingSoonBills(session.id);

      const found = result.find((b) => b.id === bill.id);
      expect(found).toBeDefined();
      expect(found?.name).toBe("近日公開テスト議案");
    });

    it("dietSessionIdがnullの場合は全会期から取得できる", async () => {
      const bill = await createTestBill({
        publish_status: "coming_soon",
        name: "全会期近日公開テスト",
      });
      billIds.push(bill.id);

      const result = await findComingSoonBills(null);

      const found = result.find((b) => b.id === bill.id);
      expect(found).toBeDefined();
    });

    it("publishedの議案は含まれない", async () => {
      const bill = await createTestBill({
        publish_status: "published",
        submitted_date: new Date().toISOString(),
      });
      billIds.push(bill.id);

      const result = await findComingSoonBills(null);

      const found = result.find((b) => b.id === bill.id);
      expect(found).toBeUndefined();
    });
  });

  // ============================================================
  // findPreviewToken
  // ============================================================

  describe("findPreviewToken", () => {
    it("有効なプレビュートークンを取得できる", async () => {
      const bill = await createTestBill();
      billIds.push(bill.id);

      const futureDate = new Date(
        Date.now() + 24 * 60 * 60 * 1000
      ).toISOString();
      const previewToken = await createTestPreviewToken(bill.id, {
        token: "valid-test-token",
        expires_at: futureDate,
      });

      const result = await findPreviewToken(bill.id, "valid-test-token");

      expect(result).not.toBeNull();
      expect(result?.expires_at).toBe(previewToken.expires_at);
    });

    it("存在しないトークンではnullを返す", async () => {
      const bill = await createTestBill();
      billIds.push(bill.id);

      const result = await findPreviewToken(bill.id, "nonexistent-token");

      expect(result).toBeNull();
    });

    it("別の議案のトークンでは取得できない", async () => {
      const bill1 = await createTestBill();
      const bill2 = await createTestBill();
      billIds.push(bill1.id, bill2.id);

      await createTestPreviewToken(bill1.id, {
        token: "bill1-token",
      });

      const result = await findPreviewToken(bill2.id, "bill1-token");

      expect(result).toBeNull();
    });
  });
  // ============================================================
  // findPublishedBillStatusChanges
  // ============================================================

  describe("findPublishedBillStatusChanges", () => {
    async function changeStatus(
      billId: string,
      status: "in_originating_house" | "enacted"
    ) {
      const { error } = await adminClient
        .from("bills")
        .update({ status })
        .eq("id", billId);
      if (error) throw new Error(`status 更新失敗: ${error.message}`);
    }

    it("公開中の議案の変化を新しい順に返し、作成時の記録と非公開の議案の変化は除く", async () => {
      const published = await createTestBill({ publish_status: "published" });
      const draft = await createTestBill({ publish_status: "draft" });
      billIds.push(published.id, draft.id);

      await changeStatus(published.id, "in_originating_house");
      await changeStatus(published.id, "enacted");
      await changeStatus(draft.id, "enacted");

      const changes = (
        await findPublishedBillStatusChanges({ offset: 0, limit: 100 })
      ).filter((change) => [published.id, draft.id].includes(change.bill_id));

      expect(
        changes.map(({ bill_id, from_status, to_status }) => ({
          bill_id,
          from_status,
          to_status,
        }))
      ).toEqual([
        {
          bill_id: published.id,
          from_status: "in_originating_house",
          to_status: "enacted",
        },
        {
          bill_id: published.id,
          from_status: "introduced",
          to_status: "in_originating_house",
        },
      ]);
      expect(changes[0]).not.toHaveProperty("bills");
    });

    it("offset 件目から limit 件まで、最新の変化から返す", async () => {
      const bill = await createTestBill({ publish_status: "published" });
      billIds.push(bill.id);
      await changeStatus(bill.id, "in_originating_house");
      await changeStatus(bill.id, "enacted");

      expect(
        await findPublishedBillStatusChanges({ offset: 0, limit: 1 })
      ).toEqual([
        expect.objectContaining({ bill_id: bill.id, to_status: "enacted" }),
      ]);
      expect(
        await findPublishedBillStatusChanges({ offset: 1, limit: 1 })
      ).toEqual([
        expect.objectContaining({
          bill_id: bill.id,
          to_status: "in_originating_house",
        }),
      ]);
    });
  });
});
