import type { PublishedDietQuestion } from "../../shared/types";
import {
  dietQuestionAnchorId,
  listQuestioners,
} from "../../shared/utils/diet-question-utils";
import { DietQuestionBody } from "./diet-question-body";
import { QuestionerAvatars } from "./questioner-avatars";

interface DietQuestionCardProps {
  question: PublishedDietQuestion;
}

/** 重要な論点は、答弁のまとめまで開いて見せる */
export function DietQuestionCard({ question }: DietQuestionCardProps) {
  return (
    <div
      id={dietQuestionAnchorId(question.id)}
      className="flex scroll-mt-28 flex-col gap-3 border-t border-mirai-border py-6 first:border-t-0 first:pt-2 last:pb-4"
    >
      <div className="flex flex-col gap-1">
        <QuestionerAvatars
          questioners={listQuestioners(question.exchange_questioners)}
        />
        <div className="text-base font-bold leading-relaxed">
          {question.question}
        </div>
      </div>
      <DietQuestionBody question={question} />
    </div>
  );
}
