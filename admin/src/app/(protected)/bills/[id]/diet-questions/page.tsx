import { DietQuestionsPage } from "@/features/diet-questions/server/components/diet-questions-page";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DietQuestionsPage billId={id} />;
}
