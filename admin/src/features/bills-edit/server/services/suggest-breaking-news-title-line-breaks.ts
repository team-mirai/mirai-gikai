import "server-only";

import { generateObject } from "ai";
import { z } from "zod";
import { AI_MODELS } from "@/lib/ai/models";
import {
  acceptBreakingNewsTitleLines,
  buildBreakingNewsTitleLineBreakPrompt,
} from "../../shared/utils/breaking-news-title-line-break";

const LINE_BREAK_MODEL = AI_MODELS.claude_sonnet_4_6;
const LINE_BREAK_TIMEOUT_MS = 30_000;
const LINE_BREAK_MAX_ATTEMPTS = 2;

const lineBreakSchema = z.object({
  lines: z.array(z.string()).describe("改行で区切った各行"),
});

/**
 * 速報画像のタイトルに LLM で改行を入れる。
 * 使えない案が返ったら理由を添えて作り直し、それでもだめなら null
 */
export async function suggestBreakingNewsTitleLineBreaks(
  title: string
): Promise<string | null> {
  let previousError: string | undefined;
  for (let attempt = 0; attempt < LINE_BREAK_MAX_ATTEMPTS; attempt++) {
    const { object } = await generateObject({
      model: LINE_BREAK_MODEL,
      schema: lineBreakSchema,
      prompt: buildBreakingNewsTitleLineBreakPrompt(title, previousError),
      abortSignal: AbortSignal.timeout(LINE_BREAK_TIMEOUT_MS),
      experimental_telemetry: {
        isEnabled: true,
        functionId: "breaking-news-title-line-break",
      },
    });
    const accepted = acceptBreakingNewsTitleLines(title, object.lines);
    if (accepted.ok) return accepted.title;
    previousError = accepted.error;
  }
  return null;
}
