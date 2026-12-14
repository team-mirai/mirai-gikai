"use client";

import { ArrowDown } from "lucide-react";
import { dietQuestionAnchorId } from "../../shared/utils/diet-question-utils";
import { DIET_QUESTION_OPEN_EVENT } from "../hooks/use-open-on-anchor";

interface DietQuestionLinkProps {
  questionId: string;
  question: string;
}

/** 記事の項目の最後に置く、国会で問われた問題へのリンク */
export function DietQuestionLink({
  questionId,
  question,
}: DietQuestionLinkProps) {
  const anchorId = dietQuestionAnchorId(questionId);
  return (
    <a
      href={`#${anchorId}`}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        window.dispatchEvent(
          new CustomEvent(DIET_QUESTION_OPEN_EVENT, { detail: anchorId })
        );
      }}
      data-diet-question-link
      className="mt-4 mb-12 flex items-center gap-3 border-l-4 border-primary py-1 pl-4"
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[13px] font-bold text-primary-accent">
          国会で質問されました
        </span>
        <span className="text-[15px] text-mirai-text underline underline-offset-[3px]">
          {question}
        </span>
      </span>
      <ArrowDown className="size-4 shrink-0 text-primary-accent" />
    </a>
  );
}
