import "server-only";
import { createAdminClient } from "@mirai-gikai/supabase";
import type { DifficultyLevelEnum } from "@/features/bill-difficulty/shared/types";

// ============================================================
// Bills
// ============================================================

/**
 * 公開済み議案を難易度コンテンツ付きで取得
 */

/** Supabase が1リクエストで返す行数の上限（既定値）。 */
const SUPABASE_MAX_ROWS = 1000;
export async function findPublishedBillsWithContents(
  difficultyLevel: DifficultyLevelEnum
) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bills")
    .select(
      `
      *,
      bill_contents!inner (
        id,
        bill_id,
        title,
        summary,
        content,
        difficulty_level,
        created_at,
        updated_at
      )
    `
    )
    .eq("publish_status", "published")
    .eq("bill_contents.difficulty_level", difficultyLevel)
    .order("submitted_date", { ascending: false, nullsFirst: false });

  if (error) {
    throw new Error(`Failed to fetch bills: ${error.message}`);
  }

  return data;
}

/**
 * 検索候補用に、公開済み議案の名称・タイトル・タグだけを取得する。
 *
 * `findPublishedBillsWithContents` は解説本文（数KB／件）まで引くため、候補の
 * 絞り込みに使うには重すぎる。ここは候補行に出す最小限だけを選ぶ。
 */
export async function findPublishedBillsForSuggest(
  difficultyLevel: DifficultyLevelEnum
) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bills")
    .select(
      `
      id,
      name,
      bill_contents!inner (title),
      bills_tags (tags (id, label))
    `
    )
    .eq("publish_status", "published")
    .eq("bill_contents.difficulty_level", difficultyLevel)
    // 提出日は null と同日の重複があるので、id を第2キーにして順序を固定する。
    // 候補は上位数件で打ち切るため、並びが揺れると出る候補そのものが変わる。
    .order("submitted_date", { ascending: false, nullsFirst: false })
    .order("id", { ascending: true });

  if (error) {
    // 候補は検索の補助なので、落とさずに空で返して検索自体は使える状態にする。
    console.error("Failed to fetch bills for suggest:", error);
    return [];
  }

  const rows = data ?? [];
  // Supabase は max_rows を超えた行を返さない。到達したら古い議案が候補から
  // 静かに落ちるので、気づけるようにログを残す。
  if (rows.length >= SUPABASE_MAX_ROWS) {
    console.warn(
      `findPublishedBillsForSuggest hit the row limit (${SUPABASE_MAX_ROWS}). ` +
        "候補から漏れる議案が出ているため、サーバー側検索への移行を検討する。"
    );
  }

  return rows;
}

/**
 * 公開済み議案を1件取得
 */
export async function findPublishedBillById(id: string) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bills")
    .select("*")
    .eq("id", id)
    .eq("publish_status", "published")
    .single();

  if (error) {
    return null;
  }

  return data;
}

/**
 * 管理者用: ステータス問わず議案を1件取得
 */
export async function findBillById(id: string) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bills")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    return null;
  }

  return data;
}

/**
 * 議案のmirai_stanceを取得
 * 非公開（is_published=false）・公開日時（publish_at）前のものも返すため、公開側で使う場合は
 * hideUnpublishedStance / isMiraiStancePublished で除外すること。
 */
export async function findMiraiStanceByBillId(billId: string) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("mirai_stances")
    .select("*")
    .eq("bill_id", billId)
    .single();

  if (error) {
    return null;
  }

  return data;
}

/**
 * 議案のタグを取得
 */
export async function findTagsByBillId(billId: string) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bills_tags")
    .select("tags(id, label)")
    .eq("bill_id", billId);

  if (error) {
    return null;
  }

  return data;
}

/**
 * 議案に紐づく動画（議論の種類ごとに最大1本）を取得
 */
export async function findVideosByBillId(billId: string) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bill_videos")
    .select("id, kind, youtube_video_id, title")
    .eq("bill_id", billId);

  // 空配列を返すとエラー結果がキャッシュされ動画が消えるため throw する
  if (error) {
    throw new Error(`Failed to fetch bill videos: ${error.message}`);
  }

  return data;
}

/**
 * 議案の公開済みの附帯決議を、衆議院→参議院の順に取得する（議案詳細ページ用）。
 * 非公開（Slack の公開確認を待っているもの）は返さない。
 */
export async function findPublishedSupplementaryResolutionsByBillId(
  billId: string
) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bill_supplementary_resolutions")
    .select("house, stance, content, reference_url, focus_points, reason")
    .eq("bill_id", billId)
    .eq("is_published", true)
    // house_enum の宣言順（HR→HC）で並ぶ
    .order("house");

  // 空配列を返すとエラー結果がキャッシュされ附帯決議が消えるため throw する
  if (error) {
    throw new Error(
      `Failed to fetch supplementary resolutions: ${error.message}`
    );
  }

  return data;
}

// ============================================================
// Bill Contents
// ============================================================

/**
 * 指定された難易度の議案コンテンツを取得
 */
export async function findBillContentByDifficulty(
  billId: string,
  difficultyLevel: DifficultyLevelEnum
) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bill_contents")
    .select("*")
    .eq("bill_id", billId)
    .eq("difficulty_level", difficultyLevel)
    .single();

  if (error) {
    console.error(`Failed to fetch bill content: ${error.message}`);
    return null;
  }

  return data;
}

// ============================================================
// Tags (bulk)
// ============================================================

import { groupTagsByBillId } from "../../shared/utils/group-tags";

/**
 * 複数のbill_idに紐づくタグを一括取得し、bill_idごとにグループ化して返す
 */
export async function findTagsByBillIds(
  billIds: string[]
): Promise<Map<string, Array<{ id: string; label: string }>>> {
  if (billIds.length === 0) {
    return new Map();
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bills_tags")
    .select("bill_id, tags(id, label)")
    .in("bill_id", billIds);

  if (error) {
    throw new Error(`Failed to fetch tags: ${error.message}`);
  }

  return groupTagsByBillId(data ?? []);
}

// ============================================================
// Diet Session Bills
// ============================================================

/**
 * 国会会期IDに紐づく公開済み議案を取得
 */
export async function findPublishedBillsByDietSession(
  dietSessionId: string,
  difficultyLevel: DifficultyLevelEnum
) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bills")
    .select(
      `
      *,
      bill_contents!inner (
        id,
        bill_id,
        title,
        summary,
        content,
        difficulty_level,
        created_at,
        updated_at
      )
    `
    )
    .eq("diet_session_id", dietSessionId)
    .eq("publish_status", "published")
    .eq("bill_contents.difficulty_level", difficultyLevel)
    .order("status_order", { ascending: true })
    .order("submitted_date", { ascending: false, nullsFirst: false });

  if (error) {
    throw new Error(`Failed to fetch bills by diet session: ${error.message}`);
  }

  return data;
}

/**
 * 前回の国会会期の公開済み議案を取得（成立法案を優先、件数制限あり）
 */
export async function findPreviousSessionBills(
  dietSessionId: string,
  difficultyLevel: DifficultyLevelEnum,
  limit: number
) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bills")
    .select(
      `
      *,
      bill_contents!inner (
        id,
        bill_id,
        title,
        summary,
        content,
        difficulty_level,
        created_at,
        updated_at
      )
    `
    )
    .eq("diet_session_id", dietSessionId)
    .eq("publish_status", "published")
    .eq("bill_contents.difficulty_level", difficultyLevel)
    .order("status_order", { ascending: true })
    .order("submitted_date", { ascending: false, nullsFirst: false })
    .limit(limit);

  if (error) {
    console.error("Failed to fetch previous session bills:", error);
    return [];
  }

  return data ?? [];
}

/**
 * 前回の国会会期の公開済み議案数を取得
 */
export async function countPublishedBillsByDietSession(
  dietSessionId: string,
  difficultyLevel: DifficultyLevelEnum
): Promise<number> {
  const supabase = createAdminClient();
  const { count, error } = await supabase
    .from("bills")
    .select("*, bill_contents!inner(difficulty_level)", {
      count: "exact",
      head: true,
    })
    .eq("diet_session_id", dietSessionId)
    .eq("publish_status", "published")
    .eq("bill_contents.difficulty_level", difficultyLevel);

  // 0件で返すとキャッシュに載って固定されるため、呼び出し側（キャッシュの外）で扱う
  if (error) {
    throw new Error(
      `Failed to count published bills by diet session: ${error.message}`
    );
  }

  return count ?? 0;
}

// ============================================================
// Featured
// ============================================================

/**
 * featured_priorityが設定されているタグを取得
 */
/**
 * featured なタグを優先度順に取得する。
 *
 * 取得に失敗したときは `null` を返す。0件と区別できないと、呼び出し側が
 * 「タグが無い」としてキャッシュに載せてしまい、一時的なエラーで絞り込みが
 * 消えたまま固定される。
 */
export async function findFeaturedTags() {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("tags")
    .select("id, label, description, featured_priority")
    .not("featured_priority", "is", null)
    // 同じ優先度のタグは label で並べる。指定しないと順序が不定で、
    // カテゴリタブの並びがデプロイごとに入れ替わりうる。
    .order("featured_priority", { ascending: true })
    .order("label", { ascending: true });

  if (error) {
    console.error("Failed to fetch featured tags:", error);
    return null;
  }

  return data ?? [];
}

/**
 * 特定タグに紐づく公開済み議案を取得（bill_contents + タグ付き）
 */
export async function findPublishedBillsByTag(
  tagId: string,
  difficultyLevel: DifficultyLevelEnum,
  dietSessionId: string | null
) {
  const supabase = createAdminClient();
  let query = supabase
    .from("bills_tags")
    .select(
      `
      bill_id,
      bills!inner (
        *,
        bill_contents!inner (
          id,
          bill_id,
          title,
          summary,
          content,
          difficulty_level,
          created_at,
          updated_at
        ),
        bills_tags!inner (
          tags (
            id,
            label
          )
        )
      )
    `
    )
    .eq("tag_id", tagId)
    .eq("bills.publish_status", "published")
    .eq("bills.bill_contents.difficulty_level", difficultyLevel);

  if (dietSessionId) {
    query = query.eq("bills.diet_session_id", dietSessionId);
  }

  const { data, error } = await query;

  if (error) {
    console.error(`Failed to fetch bills for tag:`, error);
    return null;
  }

  return data;
}

/**
 * 注目の議案を取得（is_featured = true）
 */
export async function findFeaturedBillsWithContents(
  difficultyLevel: DifficultyLevelEnum,
  dietSessionId: string | null
) {
  const supabase = createAdminClient();
  let query = supabase
    .from("bills")
    .select(
      `
      *,
      bill_contents!inner (
        id,
        bill_id,
        title,
        summary,
        content,
        difficulty_level,
        created_at,
        updated_at
      ),
      tags:bills_tags(
        tag:tags(
          id,
          label
        )
      )
    `
    )
    .eq("is_featured", true)
    .eq("bill_contents.difficulty_level", difficultyLevel)
    .order("submitted_date", { ascending: false, nullsFirst: false });

  if (dietSessionId) {
    query = query.eq("diet_session_id", dietSessionId);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Failed to fetch featured bills:", error);
    return [];
  }

  return data ?? [];
}

/**
 * AIインタビューを受付中の公開済み議案を取得
 *
 * 受付中の判定は「status = public の interview_configs があること」。
 * 公開設定は1議案に1件しか作れない（idx_interview_configs_bill_public）ので、
 * inner join でも議案の行が重複しない。
 *
 * 既に議案の配列を持っている場合は `findBillIdsWithPublicInterview` で受付中の
 * 印を付けるだけで済む。こちらは「受付中の議案そのもの」を引くためのもの。
 *
 * 国会会期では絞らない。インタビューの受付は会期の開閉とは独立に運用され、
 * 閉会中でも受付中のものは受付中として案内したいため。
 *
 * 解説本文（content）は引かない。数KB／件あるのに、カードが出すのは
 * タイトルと要約だけで、キャッシュにその分が丸ごと残ってしまう。
 */
export async function findBillsWithPublicInterview(
  difficultyLevel: DifficultyLevelEnum
) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bills")
    .select(
      `
      *,
      bill_contents!inner (
        id,
        bill_id,
        title,
        summary,
        difficulty_level,
        created_at,
        updated_at
      ),
      bills_tags (
        tags (
          id,
          label
        )
      ),
      interview_configs!inner (
        id
      )
    `
    )
    .eq("publish_status", "published")
    .eq("bill_contents.difficulty_level", difficultyLevel)
    .eq("interview_configs.status", "public")
    .order("submitted_date", { ascending: false, nullsFirst: false });

  // 空配列に潰さず投げる。呼び出し元は unstable_cache の外で受けるので、
  // 一時的なDBエラーが「0件」としてキャッシュに載ることを避けられる。
  if (error) {
    throw new Error(
      `Failed to fetch bills with public interview: ${error.message}`
    );
  }

  const rows = data ?? [];
  // Supabase は max_rows を超えた行を返さない。到達したら受付中の議案が
  // セクションから静かに落ちるので、気づけるようにログを残す。
  if (rows.length >= SUPABASE_MAX_ROWS) {
    console.warn(
      `findBillsWithPublicInterview hit the row limit (${SUPABASE_MAX_ROWS}).`
    );
  }

  return rows;
}

// ============================================================
// Coming Soon
// ============================================================

/**
 * Coming Soon議案を取得
 */
export async function findComingSoonBills(dietSessionId: string | null) {
  const supabase = createAdminClient();
  let query = supabase
    .from("bills")
    .select(
      `
      id,
      name,
      originating_house,
      shugiin_url,
      bill_contents (
        title,
        difficulty_level
      )
    `
    )
    .eq("publish_status", "coming_soon")
    .order("created_at", { ascending: false });

  if (dietSessionId) {
    query = query.eq("diet_session_id", dietSessionId);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Failed to fetch coming soon bills:", error);
    return [];
  }

  return data ?? [];
}

// ============================================================
// Preview Tokens
// ============================================================

/**
 * プレビュートークンを検証
 */
export async function findPreviewToken(billId: string, token: string) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("preview_tokens")
    .select("expires_at")
    .eq("bill_id", billId)
    .eq("token", token)
    .single();

  if (error || !data) {
    return null;
  }

  return data;
}

// ============================================================
// Interview Status
// ============================================================

/**
 * 複数のbill_idに対して、公開中のインタビュー設定があるかを一括判定
 *
 * status="public" のみで判定する。論理削除（deleted_at）された設定は
 * 削除時に status="closed" へ変更されるため、ここで自然に除外される
 * （softDeleteInterviewConfigRecord 参照）。
 */
export async function findBillIdsWithPublicInterview(
  billIds: string[]
): Promise<Set<string>> {
  if (billIds.length === 0) {
    return new Set();
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("interview_configs")
    .select("bill_id")
    .in("bill_id", billIds)
    .eq("status", "public");

  if (error) {
    console.error("Failed to fetch interview configs:", error);
    return new Set();
  }

  return new Set(data.map((row) => row.bill_id));
}

// ============================================================
// Bill status changes
// ============================================================

/**
 * 公開中の議案の審議状況の変化を、新しい順に `offset` 件目から `limit` 件取得する。
 * 議案を作ったときの記録（from_status が null）は変化ではないので除く。
 */
export async function findPublishedBillStatusChanges({
  offset,
  limit,
}: {
  offset: number;
  limit: number;
}) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bill_status_changes")
    .select(
      "id, bill_id, from_status, to_status, changed_at, bills!inner(publish_status)"
    )
    .eq("bills.publish_status", "published")
    .not("from_status", "is", null)
    .order("changed_at", { ascending: false })
    // 同時刻の変化の並びを固定するだけの第2キー（id は UUID なので向きに意味はない）
    .order("id", { ascending: true })
    .range(offset, offset + limit - 1);

  if (error) {
    throw new Error(`Failed to fetch bill status changes: ${error.message}`);
  }

  return (data ?? []).map(({ bills: _bills, ...change }) => change);
}
