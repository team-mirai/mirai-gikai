import "server-only";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { DifficultyLevelEnum } from "@/features/bill-difficulty/shared/types";
import { env } from "@/lib/env";
import { buildBillDetailMetadata } from "../../../shared/utils/bill-seo";
import { resolveBillShareImageUrl } from "../../../shared/utils/bill-share-image";
import { getBillById } from "../../loaders/get-bill-by-id";
import { BillDetailLayout } from "./bill-detail-layout";
import { BillJsonLd } from "./bill-json-ld";

/**
 * 議案詳細ページ（やさしい版・詳しい版）の Metadata。
 * 版は URL で決まり、利用者の設定（Cookie）には左右されない。
 */
export async function generateBillDetailMetadata(
  billId: string,
  level: DifficultyLevelEnum
): Promise<Metadata> {
  const bill = await getBillById(billId, level);

  if (!bill) {
    return {
      title: "議案が見つかりません",
    };
  }

  return buildBillDetailMetadata(
    bill,
    level,
    resolveBillShareImageUrl(bill, env.webUrl)
  );
}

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
