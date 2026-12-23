import type { PublishedDietQuestion } from "../../shared/types";
import { countExchanges } from "../../shared/utils/diet-question-utils";
import {
  listPortraitCredits,
  listSpeakers,
} from "../../shared/utils/speaker-portrait-utils";
import { DietQuestionCard } from "./diet-question-card";
import { DietQuestionsMore } from "./diet-questions-more";
import { PortraitCredits } from "./portrait-credits";

const OPENED_QUESTIONS = 3;

interface DietQuestionsSectionProps {
  questions: PublishedDietQuestion[];
}

/** 記事の「よくある質問」の後に置く「国会での質疑」 */
export function DietQuestionsSection({ questions }: DietQuestionsSectionProps) {
  const total = countExchanges(questions);
  const opened = questions.slice(0, OPENED_QUESTIONS);
  const rest = questions.slice(OPENED_QUESTIONS);

  return (
    <>
      <h2 id="diet-questions">国会での質疑</h2>
      <section>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm leading-relaxed text-mirai-text-note">
          {`この法案について国会で出た質疑${total}件を、${questions.length}の論点にまとめました。`}
          <span className="rounded-full bg-ai-summary-badge-bg px-2 py-0.5 text-xs font-bold text-ai-summary-badge">
            AIが要約
          </span>
        </div>
        <div className="mt-4">
          {opened.map((q) => (
            <DietQuestionCard key={q.id} question={q} />
          ))}
        </div>
        {rest.length > 0 && <DietQuestionsMore questions={rest} />}
        <PortraitCredits
          credits={listPortraitCredits(listSpeakers(questions))}
        />
      </section>
    </>
  );
}
