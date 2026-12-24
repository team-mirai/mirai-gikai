import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import type { ComponentType, ReactElement } from "react";
import { Fragment } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { LongPressSection } from "@/features/bills/client/components/bill-detail/long-press-section";
import { DifficultyInfoCard } from "@/features/bills/server/components/bill-detail/difficulty-info-card";
import { rehypeEmbedYouTube } from "./rehype-embed-youtube";
import { rehypeExternalLinks } from "./rehype-external-links";
import {
  type RehypeInjectDietQuestionsOptions,
  rehypeInjectDietQuestions,
} from "./rehype-inject-diet-questions";
import { rehypeInjectElement } from "./rehype-inject-element";
import { rehypeWrapSections } from "./rehype-wrap-sections";

// rehypeSanitizeのスキーマをカスタマイズ
const sanitizeSchema = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    a: [...(defaultSchema.attributes?.a || []), "target", "rel"],
  },
  tagNames: [
    ...(defaultSchema.tagNames || []),
    // カスタム要素を許可
    "LongPressSection",
    "DifficultyInfoCard",
  ],
};

export interface ParseMarkdownOptions {
  /** 「国会での質疑」のセクションと、記事の項目からのリンクを差し込む */
  dietQuestions?: {
    links: RehypeInjectDietQuestionsOptions["links"];
    Section: ComponentType;
    /** 1つの項目に紐づく問題の id をカンマ区切りで受け取る */
    Link: ComponentType<{ questionIds: string }>;
  };
}

/**
 * MarkdownテキストをReact Elementに変換
 * @param markdown - Markdown形式のテキスト
 * @param options - dietQuestions を渡すと、見出しの下へのリンクと「国会での質疑」の節を差し込む
 * @returns React Element（部分水和対応）
 */
export async function parseMarkdown(
  markdown: string,
  options: ParseMarkdownOptions = {}
): Promise<ReactElement> {
  const { dietQuestions } = options;
  // Markdown → mdast（remarkBreaksでソフト改行をbreak nodeに変換）
  const remarkProcessor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkBreaks);
  const parsed = remarkProcessor.parse(markdown);
  const mdast = (await remarkProcessor.run(parsed)) as typeof parsed;

  // mdast → hast（rehypeプラグイン適用）
  const hast = await unified()
    .use(remarkRehype)
    .use(rehypeWrapSections)
    .use(rehypeInjectElement, {
      injections: [
        {
          targetH2Index: 3,
          tagName: "LongPressSection",
        },
        {
          targetH2Index: -1,
          tagName: "DifficultyInfoCard",
        },
      ],
    })
    .use(rehypeSanitize, sanitizeSchema)
    // サニタイズの後に差し込む。中身は記事の本文ではなく、こちらで組み立てた要素だけ
    .use(
      rehypeInjectDietQuestions,
      dietQuestions && {
        sectionTagName: "DietQuestionsSection",
        linkTagName: "DietQuestionLink",
        links: dietQuestions.links,
      }
    )
    .use(rehypeExternalLinks)
    .use(rehypeEmbedYouTube)
    .run(mdast);

  // hast → React Element（部分水和）
  return toJsxRuntime(hast, {
    Fragment,
    jsx,
    jsxs,
    components: {
      LongPressSection, // Client Componentとして水和
      DifficultyInfoCard, // Client Componentとして水和
      ...(dietQuestions && {
        DietQuestionsSection: dietQuestions.Section,
        DietQuestionLink: dietQuestions.Link,
      }),
    },
  });
}
