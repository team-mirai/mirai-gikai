"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import type { PublishedDietQuestion } from "../../shared/types";
import { dietQuestionAnchorId } from "../../shared/utils/diet-question-utils";
import { useOpenOnAnchor } from "../hooks/use-open-on-anchor";
import { DietQuestionRow } from "./diet-question-row";

/** 閉じているときにも並べておく論点の数 */
const VISIBLE_ROWS = 5;

interface DietQuestionsMoreProps {
  questions: PublishedDietQuestion[];
}

/**
 * 上位以外の論点は、はじめの数件だけ並べて残りは閉じておく。記事のリンクで
 * 閉じた中の論点が指されたら残りを開き、その論点までスクロールする
 */
export function DietQuestionsMore({ questions }: DietQuestionsMoreProps) {
  const visible = questions.slice(0, VISIBLE_ROWS);
  const hidden = questions.slice(VISIBLE_ROWS);
  const anchorIds = hidden.map((q) => dietQuestionAnchorId(q.id));
  const [open, setOpen, target] = useOpenOnAnchor(anchorIds);
  const toggleRef = useRef<HTMLButtonElement>(null);

  // 閉じているあいだは中の論点が隠れていてブラウザがスクロールできないので、開いてから動かす。
  // target は指されるたびに作り直されるので、手で開いたときにはスクロールしない
  useEffect(() => {
    if (!target) return;
    document.getElementById(target.id)?.scrollIntoView({ block: "start" });
  }, [target]);

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) return;
    // 閉じると一覧が縮んでボタンが画面の上へ外れるので、縮んだあとのボタンの位置へ戻す
    requestAnimationFrame(() =>
      toggleRef.current?.scrollIntoView({ block: "nearest" })
    );
  };

  return (
    <div>
      <div className="text-sm font-bold text-mirai-text">
        ほかに国会で質問されたこと
      </div>
      <Collapsible
        open={open}
        onOpenChange={onOpenChange}
        className="group/more mt-2"
      >
        {visible.map((q) => (
          <DietQuestionRow key={q.id} question={q} />
        ))}
        {hidden.length > 0 && (
          <>
            {/* 記事のリンクから開けるよう、閉じていても各論点を置いておく。
                forceMount では Radix が hidden 属性を付けないので、閉じたときはクラスで隠す */}
            <CollapsibleContent
              forceMount
              className="data-[state=closed]:hidden"
            >
              {hidden.map((q) => (
                <DietQuestionRow key={q.id} question={q} />
              ))}
            </CollapsibleContent>
            <div className="flex justify-center pt-4">
              <CollapsibleTrigger asChild>
                <Button
                  ref={toggleRef}
                  variant="outline"
                  className="h-11 scroll-mt-28 border-mirai-text px-6 text-mirai-text shadow-none has-[>svg]:px-6"
                >
                  {open ? "閉じる" : `残り${hidden.length}の論点を見る`}
                  <ChevronDown className="size-4 text-mirai-text-muted transition-transform group-data-[state=open]/more:rotate-180" />
                </Button>
              </CollapsibleTrigger>
            </div>
          </>
        )}
      </Collapsible>
    </div>
  );
}
