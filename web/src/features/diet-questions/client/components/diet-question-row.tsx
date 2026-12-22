"use client";

import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import type { PublishedDietQuestion } from "../../shared/types";
import {
  dietQuestionAnchorId,
  listQuestioners,
} from "../../shared/utils/diet-question-utils";
import { useOpenOnAnchor } from "../hooks/use-open-on-anchor";
import { DietQuestionBody } from "./diet-question-body";

interface DietQuestionRowProps {
  question: PublishedDietQuestion;
}

/** そのほかの問題は問いだけを並べ、同じ行で開け閉めする */
export function DietQuestionRow({ question }: DietQuestionRowProps) {
  const anchorId = dietQuestionAnchorId(question.id);
  const [open, setOpen] = useOpenOnAnchor(anchorId);

  return (
    <Collapsible
      id={anchorId}
      open={open}
      onOpenChange={setOpen}
      className="group/row scroll-mt-28 border-t border-mirai-border"
    >
      <CollapsibleTrigger asChild>
        <Button
          variant="ghost"
          className="h-auto w-full justify-between gap-3 whitespace-normal rounded-none px-0 py-3 text-left hover:bg-transparent"
        >
          <span className="flex flex-col gap-0.5">
            <span className="text-sm font-bold leading-relaxed text-mirai-text">
              {question.question}
            </span>
            <span className="text-xs font-normal text-mirai-text-note">
              質問した議員{" "}
              {listQuestioners(question.exchange_questioners).length}
              人・質疑 {question.exchange_questioners.length}件
            </span>
          </span>
          <ChevronDown className="size-4 shrink-0 text-mirai-text-muted transition-transform group-data-[state=open]/row:rotate-180" />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="pt-3 pb-4">
        <DietQuestionBody question={question} />
      </CollapsibleContent>
    </Collapsible>
  );
}
