"use client";

import { ChevronDown } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import type { PublishedDietQuestion } from "../../shared/types";
import {
  countExchanges,
  dietQuestionAnchorId,
} from "../../shared/utils/diet-question-utils";
import { useOpenOnAnchor } from "../hooks/use-open-on-anchor";
import { DietQuestionRow } from "./diet-question-row";

interface DietQuestionsMoreProps {
  questions: PublishedDietQuestion[];
}

/**
 * 上位以外の論点は、一覧ごと閉じておく。記事のリンクで中の論点が
 * 指されたら一覧を開き、その論点までスクロールする
 */
export function DietQuestionsMore({ questions }: DietQuestionsMoreProps) {
  const anchorIds = questions.map((q) => dietQuestionAnchorId(q.id));
  const [open, setOpen, target] = useOpenOnAnchor(anchorIds);
  const exchangeCount = countExchanges(questions);

  // 閉じているあいだは中の論点が隠れていてブラウザがスクロールできないので、開いてから動かす。
  // target は指されるたびに作り直されるので、手で開いたときにはスクロールしない
  useEffect(() => {
    if (!target) return;
    document.getElementById(target.id)?.scrollIntoView({ block: "start" });
  }, [target]);

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="group/more mt-4">
      <CollapsibleTrigger asChild>
        <Button
          variant="ghost"
          className="h-auto w-full justify-between gap-3 whitespace-normal rounded-xl border border-mirai-border px-4 py-3 text-left hover:bg-transparent"
        >
          <span className="flex flex-col gap-0.5">
            <span className="text-[15px] font-bold text-mirai-text">
              ほかに国会で質問されたこと
            </span>
            <span className="text-xs font-normal text-mirai-text-note">
              {`${questions.length}の論点・質疑 ${exchangeCount}件`}
            </span>
          </span>
          <ChevronDown className="size-4 shrink-0 text-mirai-text-muted transition-transform group-data-[state=open]/more:rotate-180" />
        </Button>
      </CollapsibleTrigger>
      {/* 記事のリンクから開けるよう、閉じていても各論点を置いておく。
          forceMount では Radix が hidden 属性を付けないので、閉じたときはクラスで隠す */}
      <CollapsibleContent forceMount className="data-[state=closed]:hidden">
        <div className="mt-2">
          {questions.map((q) => (
            <DietQuestionRow key={q.id} question={q} />
          ))}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
