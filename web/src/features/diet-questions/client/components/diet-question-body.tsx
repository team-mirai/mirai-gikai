"use client";

import { ChevronDown, Landmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import type { PublishedDietQuestion } from "../../shared/types";
import { DietExchangeList } from "./diet-exchange-list";

interface DietQuestionBodyProps {
  question: PublishedDietQuestion;
}

/** 答弁のまとめと、開くと出る国会でのやり取り */
export function DietQuestionBody({ question }: DietQuestionBodyProps) {
  const total = question.exchange_questioners.length;
  const shown = question.exchanges.length;
  return (
    <div className="flex flex-col gap-3">
      <div className="border-l-4 border-primary pl-4 text-[15px] leading-relaxed">
        <div className="text-sm font-bold text-primary-accent">
          答弁のまとめ
        </div>
        {question.answer_summary}
      </div>
      <Collapsible className="group/fold rounded-xl border border-mirai-border">
        <CollapsibleTrigger asChild>
          <Button
            variant="ghost"
            className="h-auto w-full justify-between gap-3 whitespace-normal rounded-xl px-4 py-3 text-left hover:bg-transparent"
          >
            <span className="flex items-center gap-3">
              <Landmark className="size-5 text-primary-accent" />
              <span className="flex flex-col">
                <span className="text-[15px] font-bold text-mirai-text">
                  国会でのやり取りを見る
                </span>
                <span className="text-xs font-normal text-mirai-text-note">
                  {total > shown
                    ? `質疑 ${total}件のうち${shown}件`
                    : `質疑 ${total}件`}
                </span>
              </span>
            </span>
            <ChevronDown className="size-4 text-mirai-text-muted transition-transform group-data-[state=open]/fold:rotate-180" />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="border-t border-mirai-border px-4 py-4">
          <DietExchangeList exchanges={question.exchanges} />
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
