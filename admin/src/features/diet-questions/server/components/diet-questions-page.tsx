import "server-only";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { routes } from "@/lib/routes";
import { DietQuestionSettingsForm } from "../../client/components/diet-question-settings-form";
import { getDietQuestionsPageData } from "../loaders/get-diet-questions-page-data";

export async function DietQuestionsPage({ billId }: { billId: string }) {
  const data = await getDietQuestionsPageData(billId);
  if (!data) {
    notFound();
  }
  const { billName, headings, questions } = data;

  return (
    <div>
      <div className="mb-6">
        <Link
          href={routes.billEdit(billId)}
          className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="h-4 w-4" />
          議案編集に戻る
        </Link>
      </div>

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">国会での質疑</h1>
        <p className="mt-1 text-sm text-gray-600">議案: {billName}</p>
        <p className="mt-1 text-sm text-gray-600">
          論点ごとに、記事のどの見出しの下にリンクを置くかと、公開するかを決めます。論点やまとめの文面は自動の取り込みで更新されます。
        </p>
      </div>

      {questions.length === 0 ? (
        <p className="rounded border bg-white p-6 text-sm text-gray-500">
          国会での質疑はまだありません。
        </p>
      ) : (
        <div className="space-y-6">
          {questions.map((question) => (
            <DietQuestionSettingsForm
              // 保存後の再読み込みで、更新日時が変わったら入力をサーバーの値に戻す
              key={`${question.id}-${question.updated_at}`}
              billId={billId}
              question={question}
              headings={headings}
            />
          ))}
        </div>
      )}
    </div>
  );
}
