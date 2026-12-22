"use client";

import { ArrowDown, ChevronDown } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { dietQuestionAnchorId } from "../../shared/utils/diet-question-utils";
import { DIET_QUESTION_OPEN_EVENT } from "../hooks/use-open-on-anchor";

interface LinkedQuestion {
  id: string;
  question: string;
}

interface DietQuestionLinkProps {
  questions: LinkedQuestion[];
}

/**
 * 記事の項目の最後に置く、国会で問われた問題へのリンク。
 * 1つの項目に複数紐づくときは1件目だけを出し、残りは開いて見せる
 */
export function DietQuestionLink({ questions }: DietQuestionLinkProps) {
  const [open, setOpen] = useState(false);
  if (questions.length === 0) return null;

  const [first, ...rest] = questions;
  const shown = open ? questions : [first];

  return (
    <div className="mt-4 mb-8 flex flex-col border-l-4 border-primary py-1 pl-4">
      <span className="text-[13px] font-bold text-primary-accent">
        国会で質問されました
      </span>
      {shown.map((q) => (
        <QuestionAnchor key={q.id} {...q} />
      ))}
      {rest.length > 0 && (
        <Button
          variant="ghost"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="mt-1 h-auto gap-1 self-start rounded-none p-0 has-[>svg]:px-0 text-[13px] font-bold text-primary-accent hover:bg-transparent hover:text-primary-accent"
        >
          {open ? "閉じる" : `ほか${rest.length}件の質問を見る`}
          <ChevronDown
            className={`size-4 transition-transform ${open ? "rotate-180" : ""}`}
          />
        </Button>
      )}
    </div>
  );
}

function QuestionAnchor({ id, question }: LinkedQuestion) {
  const anchorId = dietQuestionAnchorId(id);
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
      className="flex items-center gap-3 py-1.5"
    >
      <span className="min-w-0 flex-1 text-[15px] text-mirai-text underline underline-offset-[3px]">
        {question}
      </span>
      <ArrowDown className="size-4 shrink-0 text-primary-accent" />
    </a>
  );
}
