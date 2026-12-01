import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDifficultyLevel } from "@/features/bill-difficulty/server/loaders/get-difficulty-level";
import { BillDetailLayout } from "@/features/bills/server/components/bill-detail/bill-detail-layout";
import { BillJsonLd } from "@/features/bills/server/components/bill-detail/bill-json-ld";
import { getBillById } from "@/features/bills/server/loaders/get-bill-by-id";
import {
  billSeoDescription,
  billSeoTitle,
} from "@/features/bills/shared/utils/bill-seo";
import { resolveBillShareImageUrl } from "@/features/bills/shared/utils/bill-share-image";
import { env } from "@/lib/env";
import { routes } from "@/lib/routes";

interface BillDetailPageProps {
  params: Promise<{
    id: string;
  }>;
}

export async function generateMetadata({
  params,
}: BillDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const bill = await getBillById(id);

  if (!bill) {
    return {
      title: "議案が見つかりません",
    };
  }

  // 正式名称でも、わかりやすいタイトルでも検索に当たるよう両方を載せる
  const title = billSeoTitle(bill);
  const description = billSeoDescription(bill);
  const shareImageUrl = resolveBillShareImageUrl(bill, env.webUrl);

  return {
    title,
    description,
    alternates: {
      canonical: routes.billDetail(bill.id),
    },
    openGraph: {
      title,
      description,
      type: "article",
      publishedTime: bill.submitted_date ?? undefined,
      modifiedTime: bill.updated_at,
      images: [
        {
          url: shareImageUrl,
          alt: `${bill.name} のOGPイメージ`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [shareImageUrl],
    },
  };
}

export default async function BillDetailPage({ params }: BillDetailPageProps) {
  const { id } = await params;
  const [billWithContent, currentDifficulty] = await Promise.all([
    getBillById(id),
    getDifficultyLevel(),
  ]);

  if (!billWithContent) {
    notFound();
  }

  return (
    <>
      <BillJsonLd bill={billWithContent} />
      <BillDetailLayout
        bill={billWithContent}
        currentDifficulty={currentDifficulty}
      />
    </>
  );
}
