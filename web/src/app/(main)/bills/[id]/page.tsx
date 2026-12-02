import type { Metadata } from "next";
import { BillDetailPage } from "@/features/bills/server/components/bill-detail/bill-detail-page";
import { generateBillDetailMetadata } from "@/features/bills/server/loaders/generate-bill-detail-metadata";

interface BillDetailRouteProps {
  params: Promise<{
    id: string;
  }>;
}

// やさしい版。詳しい版は ./detailed/page.tsx
export async function generateMetadata({
  params,
}: BillDetailRouteProps): Promise<Metadata> {
  const { id } = await params;
  return generateBillDetailMetadata(id, "normal");
}

export default async function BillDetailRoute({
  params,
}: BillDetailRouteProps) {
  const { id } = await params;
  return <BillDetailPage billId={id} level="normal" />;
}
