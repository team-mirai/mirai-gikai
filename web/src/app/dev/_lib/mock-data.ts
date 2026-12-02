import type {
  BillContent,
  BillStatusEnum,
  BillWithContent,
} from "@/features/bills/shared/types";

export const allBillStatuses: BillStatusEnum[] = [
  "preparing",
  "introduced",
  "in_originating_house",
  "in_receiving_house",
  "enacted",
  "rejected",
];

export function createMockBillContent(
  overrides: Partial<BillContent> = {}
): BillContent {
  return {
    id: "mock-content-001",
    bill_id: "mock-bill-001",
    title: "サンプル法案のタイトル",
    summary:
      "この法案は開発プレビュー用のサンプルデータです。法案の要約文がここに表示されます。実際のデータではありません。",
    content: "# サンプルコンテンツ\n\n本文がここに入ります。",
    difficulty_level: "normal",
    created_at: "2026-02-15T00:00:00Z",
    updated_at: "2026-02-15T00:00:00Z",
    ...overrides,
  };
}

const baseBill: BillWithContent = {
  id: "mock-bill-001",
  name: "サンプル法案（第XXX回国会提出）",
  status: "in_originating_house",
  originating_house: "HR",
  proposal_type: "cabinet",
  is_featured: false,
  is_review_completed: true,
  article_kind: "standard",
  thumbnail_url: null,
  share_thumbnail_url: null,
  published_at: "2026-02-15",
  submitted_date: "2026-02-15",
  publish_status: "published",
  shugiin_url: null,
  slug: null,
  common_name: null,
  status_note: null,
  status_order: 3,
  publish_status_order: 2,
  diet_session_id: "mock-session",
  first_published_at: null,
  knowledge_source: null,
  use_knowledge_source_in_chat: false,
  created_at: "2026-02-15T00:00:00Z",
  updated_at: "2026-02-15T00:00:00Z",
  bill_content: createMockBillContent(),
  tags: [
    { id: "tag-1", label: "経済" },
    { id: "tag-2", label: "環境" },
  ],
};

export function createMockBill(
  overrides: Partial<BillWithContent> = {}
): BillWithContent {
  return {
    ...baseBill,
    ...overrides,
  };
}
