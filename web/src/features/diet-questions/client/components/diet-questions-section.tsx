import type { PublishedDietQuestion } from "../../shared/types";
import {
  listPortraitCredits,
  listSpeakers,
} from "../../shared/utils/speaker-portrait-utils";
import { DietQuestionCard } from "./diet-question-card";
import { DietQuestionRow } from "./diet-question-row";
import { PortraitCredits } from "./portrait-credits";

const OPENED_QUESTIONS = 3;

interface DietQuestionsSectionProps {
  questions: PublishedDietQuestion[];
}

/** 記事の「よくある質問」の後に置く「国会での質疑」 */
export function DietQuestionsSection({ questions }: DietQuestionsSectionProps) {
  const total = questions.reduce(
    (sum, q) => sum + q.exchange_questioners.length,
    0
  );
  const opened = questions.slice(0, OPENED_QUESTIONS);
  const rest = questions.slice(OPENED_QUESTIONS);

  return (
    <>
      <h2 id="diet-questions">国会での質疑</h2>
      <section>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm leading-relaxed text-mirai-text-note">
          {`この法案について国会で出た質疑${total}件を、${questions.length}つの問題にまとめました。`}
          <span className="rounded-full bg-ai-summary-badge-bg px-2 py-0.5 text-xs font-bold text-ai-summary-badge">
            AIが要約
          </span>
        </div>
        <div className="mt-4">
          {opened.map((q) => (
            <DietQuestionCard key={q.id} question={q} />
          ))}
        </div>
        {rest.length > 0 && (
          <div className="mt-4">
            <div className="mb-2 text-sm font-bold text-mirai-text">
              ほかに国会で質問されたこと
            </div>
            {rest.map((q) => (
              <DietQuestionRow key={q.id} question={q} />
            ))}
          </div>
        )}
        <PortraitCredits
          credits={listPortraitCredits(listSpeakers(questions))}
        />
      </section>
    </>
  );
}
