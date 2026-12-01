import type { Metadata } from "next";
import {
  BillDetailPage,
  generateBillDetailMetadata,
} from "@/features/bills/server/components/bill-detail/bill-detail-page";

interface BillDetailDetailedRouteProps {
  params: Promise<{
    id: string;
  }>;
}

// 詳しい版。やさしい版は ../page.tsx
export async function generateMetadata({
  params,
}: BillDetailDetailedRouteProps): Promise<Metadata> {
  const { id } = await params;
  return generateBillDetailMetadata(id, "hard");
}

export default async function BillDetailDetailedRoute({
  params,
}: BillDetailDetailedRouteProps) {
  const { id } = await params;
  return <BillDetailPage billId={id} level="hard" />;
}
