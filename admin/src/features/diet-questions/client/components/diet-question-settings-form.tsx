"use client";

import { normalizeHeadingText } from "@mirai-gikai/shared/diet-questions/heading-text";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { DifficultyLevel } from "@/features/bills-edit/shared/types/bill-contents";
import { saveDietQuestionSettings } from "../../server/actions/save-diet-question-settings";
import type { DietQuestionWithExchanges } from "../../shared/types";
import { matchSavedHeadings } from "../../shared/utils/match-saved-headings";
import { HeadingChoices } from "./heading-choices";

const VERSION_LABELS: Record<DifficultyLevel, string> = {
  normal: "やさしい版の見出し",
  hard: "くわしい版の見出し",
};

interface DietQuestionSettingsFormProps {
  billId: string;
  question: DietQuestionWithExchanges;
  headings: Record<DifficultyLevel, string[]>;
}

function useHeadingSelection(savedTexts: string[], headings: string[]) {
  // 記事の見出しは保存後の再読み込みで変わりうるので、選んだ文言だけを持ち、突き合わせは毎回やり直す
  const [texts, setTexts] = useState(savedTexts);
  const { selected, missing } = matchSavedHeadings(texts, headings);
  const sameHeading = (a: string, b: string) =>
    normalizeHeadingText(a) === normalizeHeadingText(b);

  return {
    selected,
    missing,
    toggle: (heading: string, checked: boolean) =>
      setTexts((prev) =>
        checked
          ? [...prev, heading]
          : prev.filter((t) => !sameHeading(t, heading))
      ),
    removeMissing: (text: string) =>
      setTexts((prev) => prev.filter((t) => t !== text)),
    // 記事の順に並べ、記事にない文言は外されるまで残す
    texts: () => [...selected, ...missing],
  };
}

export function DietQuestionSettingsForm({
  billId,
  question,
  headings,
}: DietQuestionSettingsFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isPublished, setIsPublished] = useState(question.is_published);
  const selections = {
    normal: useHeadingSelection(question.normal_heading_texts, headings.normal),
    hard: useHeadingSelection(question.hard_heading_texts, headings.hard),
  };
  const idPrefix = `diet-question-${question.id}`;

  const handleSave = () => {
    startTransition(async () => {
      const result = await saveDietQuestionSettings(billId, question.id, {
        normalHeadingTexts: selections.normal.texts(),
        hardHeadingTexts: selections.hard.texts(),
        isPublished,
        expectedUpdatedAt: question.updated_at,
      });
      if (result.success) {
        toast.success("論点の設定を保存しました");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-start gap-2 text-base">
          <span className="text-gray-500">{question.display_order}.</span>
          <span className="flex-1">{question.question}</span>
          <Badge variant={question.is_published ? "default" : "secondary"}>
            {question.is_published ? "公開中" : "非公開"}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1 text-sm text-gray-600">
          <p className="whitespace-pre-wrap">{question.answer_summary}</p>
          <p>やり取り {question.bill_diet_exchanges.length}件</p>
        </div>

        <div className="flex items-center gap-2">
          <Switch
            id={`${idPrefix}-published`}
            checked={isPublished}
            onCheckedChange={setIsPublished}
            disabled={isPending}
          />
          <Label htmlFor={`${idPrefix}-published`}>公開する</Label>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {(["normal", "hard"] as const).map((version) => (
            <HeadingChoices
              key={version}
              idPrefix={`${idPrefix}-${version}`}
              label={VERSION_LABELS[version]}
              headings={headings[version]}
              selected={selections[version].selected}
              missing={selections[version].missing}
              disabled={isPending}
              onToggle={selections[version].toggle}
              onRemoveMissing={selections[version].removeMissing}
            />
          ))}
        </div>

        <div className="flex justify-end">
          <Button onClick={handleSave} disabled={isPending}>
            {isPending ? "保存中..." : "保存する"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
