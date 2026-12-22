import { DietQuestionLink } from "@/features/diet-questions/client/components/diet-question-link";
import { DietQuestionsSection } from "@/features/diet-questions/client/components/diet-questions-section";
import type { PublishedDietQuestion } from "@/features/diet-questions/shared/types";
import { type ParseMarkdownOptions, parseMarkdown } from "@/lib/markdown";
import type { BillWithContent } from "../../../shared/types";

interface BillContentProps {
  bill: BillWithContent;
  dietQuestions?: PublishedDietQuestion[];
}

export async function BillContent({
  bill,
  dietQuestions = [],
}: BillContentProps) {
  const markdownContent = bill.bill_content?.content;

  if (!markdownContent) {
    return null;
  }

  const content = await parseMarkdown(markdownContent, {
    dietQuestions: toDietQuestionsOption(
      dietQuestions,
      bill.bill_content?.difficulty_level === "hard"
    ),
  });

  return (
    <div
      className="
            markdown-content max-w-none text-base
            [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:mb-4
            [&_h2]:text-[22px] [&_h2]:font-bold [&_h2]:mb-4
            [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:mb-2
            [&_h4]:text-base [&_h4]:font-bold [&_h4]:mt-6 [&_h4]:mb-2
            [&_p]:mb-4 [&_p]:leading-relaxed
            [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4
            [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-4
            [&_li]:mb-4 [&_li>ul]:mt-4 [&_li>ol]:mt-4
            [&_a:not([data-diet-question-link])]:!underline [&_a]:!underline-offset-[3px]
            [&_a:hover]:opacity-70
            [&_blockquote]:border-l-4 [&_blockquote]:border-gray-300
            [&_blockquote]:pl-4
            [&_pre]:bg-gray-100 [&_pre]:p-4 [&_pre]:rounded [&_pre]:overflow-x-auto
            [&_code]:bg-gray-100 [&_code]:px-1 [&_code]:rounded
            [&_section]:bg-white [&_section]:px-4 [&_section]:py-8 [&_section]:rounded-md [&_section]:mb-9
            [&_section]:break-all
            [&_section>*:last-child]:mb-0
            [&_section:has(>iframe)]:p-0
            [&_iframe.youtube-embed]:w-full [&_iframe.youtube-embed]:aspect-video [&_iframe.youtube-embed]:mb-4
            [&_iframe.youtube-embed]:rounded-lg [&_iframe.youtube-embed]:shadow-md
          "
    >
      {content}
    </div>
  );
}

function toDietQuestionsOption(
  questions: PublishedDietQuestion[],
  isHard: boolean
): ParseMarkdownOptions["dietQuestions"] {
  if (questions.length === 0) return undefined;
  const questionTexts = new Map(questions.map((q) => [q.id, q.question]));
  return {
    links: questions.map((q) => ({
      questionId: q.id,
      headingTexts: isHard ? q.hard_heading_texts : q.normal_heading_texts,
    })),
    Section: () => <DietQuestionsSection questions={questions} />,
    Link: ({ questionIds }) => (
      <DietQuestionLink
        questions={questionIds.split(",").flatMap((id) => {
          const question = questionTexts.get(id);
          return question === undefined ? [] : [{ id, question }];
        })}
      />
    ),
  };
}
