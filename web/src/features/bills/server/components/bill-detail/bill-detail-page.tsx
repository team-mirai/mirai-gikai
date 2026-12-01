import "server-only";
import { notFound } from "next/navigation";
import type { DifficultyLevelEnum } from "@/features/bill-difficulty/shared/types";
import { getBillById } from "../../loaders/get-bill-by-id";
import { BillDetailLayout } from "./bill-detail-layout";
import { BillJsonLd } from "./bill-json-ld";

interface BillDetailPageProps {
  billId: string;
  level: DifficultyLevelEnum;
}

/** 議案詳細ページ（やさしい版・詳しい版）の本体 */
export async function BillDetailPage({ billId, level }: BillDetailPageProps) {
  const bill = await getBillById(billId, level);

  if (!bill) {
    notFound();
  }

  return (
    <>
      <BillJsonLd bill={bill} level={level} />
      <BillDetailLayout bill={bill} currentDifficulty={level} showVersionLink />
    </>
  );
}
