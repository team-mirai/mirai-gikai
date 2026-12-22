"use client";

import { ChevronDown, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import type {
  PortraitCredit,
  PortraitSource,
} from "../../shared/utils/speaker-portrait-utils";

/** 国会超速報の「顔写真の出典」。写真ごとの元ページ・取得日・加工内容はここに載っている */
const CREDITS_PAGE_URL = "https://chosokuho.team-mir.ai/credits";

const SOURCE_LABELS: Record<PortraitSource, string> = {
  kantei:
    "首相官邸ホームページの写真（公共データ利用規約（第1.0版））を、チームみらいが加工して作成",
  "team-mirai": "チームみらい公式サイトの写真を、チームみらいが加工して作成",
};

interface PortraitCreditsProps {
  credits: PortraitCredit[];
}

/** 「国会での質疑」の最後に、このページに出した顔写真の出典を開閉できる形で置く */
export function PortraitCredits({ credits }: PortraitCreditsProps) {
  if (credits.length === 0) return null;

  return (
    <Collapsible className="group/credits mt-6 border-t border-mirai-border pt-4">
      <CollapsibleTrigger asChild>
        <Button
          variant="ghost"
          className="h-auto gap-1 rounded-none p-0 has-[>svg]:px-0 text-xs font-bold text-mirai-text-note hover:bg-transparent hover:text-mirai-text-note"
        >
          このページの顔写真の出典
          <ChevronDown className="size-3.5 transition-transform group-data-[state=open]/credits:rotate-180" />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="mt-3 flex flex-col gap-3 text-xs leading-relaxed text-mirai-text-note">
        <p>
          円形の顔写真は、国会超速報が元の写真を切り抜き・縮小したものです。発言者を見分けるためのもので、本人や所属組織の推薦・承認ではありません。
        </p>
        {/* 記事本文の ul/li の余白と記号が効くので、リストは div で組む */}
        <div className="flex flex-col gap-1.5">
          {credits.map((c) => (
            <div key={c.name}>
              <b className="mr-2 text-mirai-text">{c.name}</b>
              {SOURCE_LABELS[c.source]}
            </div>
          ))}
        </div>
        <a
          href={CREDITS_PAGE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 self-start text-primary-accent"
        >
          写真ごとの出典と取得日は国会超速報の「顔写真の出典」にあります
          <ExternalLink className="size-3" />
        </a>
      </CollapsibleContent>
    </Collapsible>
  );
}
