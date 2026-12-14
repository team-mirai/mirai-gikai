"use client";

import { ChevronDown, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { HOUSE_LABELS } from "@/features/bills/shared/types";
import { cn } from "@/lib/utils";
import type { DietExchange } from "../../shared/types";
import {
  formatMeetingDate,
  splitSummaryLines,
} from "../../shared/utils/diet-question-utils";
import { SpeakerAvatar } from "./speaker-avatar";

interface DietExchangeListProps {
  exchanges: DietExchange[];
}

/** 質問と答弁を、国会超速報と同じ吹き出しで並べる */
export function DietExchangeList({ exchanges }: DietExchangeListProps) {
  return (
    <div className="flex flex-col gap-6">
      {exchanges.map((x, i) => {
        const meeting = `${formatMeetingDate(x.meeting_date)} ${HOUSE_LABELS[x.house]}${x.meeting_name}`;
        const prev = exchanges[i - 1];
        const showMeeting =
          !prev ||
          `${formatMeetingDate(prev.meeting_date)} ${HOUSE_LABELS[prev.house]}${prev.meeting_name}` !==
            meeting;
        return (
          <div key={x.id} className="flex flex-col gap-3">
            {showMeeting && (
              <div className="text-sm text-mirai-text-note">{meeting}</div>
            )}
            <Message
              side="question"
              label="質問"
              name={x.questioner_name}
              note={x.questioner_party}
              imageUrl={x.questioner_image_url}
              summary={x.question_summary}
              original={x.question_text}
            />
            <Message
              side="answer"
              label="答弁"
              name={x.answerer_name}
              note={x.answerer_title}
              imageUrl={x.answerer_image_url}
              summary={x.answer_summary}
              original={x.answer_text}
            />
            {x.source_url && (
              <a
                href={x.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 self-end text-xs text-mirai-text-note"
              >
                国会超速報で見る
                <ExternalLink className="size-3" />
              </a>
            )}
          </div>
        );
      })}
    </div>
  );
}

interface MessageProps {
  side: "question" | "answer";
  label: string;
  name: string;
  note: string | null;
  imageUrl: string | null;
  summary: string;
  original: string;
}

function Message({
  side,
  label,
  name,
  note,
  imageUrl,
  summary,
  original,
}: MessageProps) {
  const isAnswer = side === "answer";
  return (
    <div
      className={cn(
        "flex max-w-[88%] gap-2.5 max-sm:max-w-full",
        isAnswer && "flex-row-reverse self-end"
      )}
    >
      <SpeakerAvatar
        name={name}
        imageUrl={imageUrl}
        className="max-sm:size-8"
      />
      <div
        className={cn("flex min-w-0 flex-col gap-1", isAnswer && "items-end")}
      >
        <div className="text-xs font-bold text-mirai-text-slate">
          {label}
          <span className="ml-1.5">{name}</span>
          {note && (
            <span className="ml-1.5 font-normal text-mirai-text-note">
              {note}
            </span>
          )}
        </div>
        <div
          className={cn(
            "border px-4 py-3 text-sm leading-[1.85] text-mirai-text",
            isAnswer
              ? "rounded-2xl rounded-tr-sm border-diet-answer-border bg-diet-answer-bg"
              : "rounded-2xl rounded-tl-sm border-diet-question-border bg-white"
          )}
        >
          <div className="flex flex-col gap-1.5">
            {splitSummaryLines(summary).map((line) => (
              <div key={line} className="flex gap-2">
                <span aria-hidden className="text-mirai-text-muted">
                  •
                </span>
                <span>{line}</span>
              </div>
            ))}
          </div>
          <Original text={original} isAnswer={isAnswer} />
        </div>
      </div>
    </div>
  );
}

function Original({ text, isAnswer }: { text: string; isAnswer: boolean }) {
  return (
    <Collapsible
      className={cn(
        "group/original mt-2.5 border-t border-dashed pt-2",
        isAnswer
          ? "border-diet-answer-original-divider"
          : "border-diet-original-divider"
      )}
    >
      <CollapsibleTrigger asChild>
        <Button
          variant="ghost"
          className="h-auto gap-1 rounded-none p-0 text-[13px] font-bold text-primary-accent hover:bg-transparent hover:text-primary-accent"
        >
          原文を見る
          <ChevronDown className="size-3.5 transition-transform group-data-[state=open]/original:rotate-180" />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="mt-2 max-h-[420px] overflow-y-auto whitespace-pre-wrap text-sm leading-[1.9]">
        {text}
      </CollapsibleContent>
    </Collapsible>
  );
}
