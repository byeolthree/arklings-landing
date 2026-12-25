// 채널별 각색의 모델 호출(서버 전용). 채널 하나에 한 번 부르고, 결과는 lib/marketing/editions.ts의 fitEdition이 채널 한도에 다시 맞춘다.
import { generateText, Output } from "ai";
import { z } from "zod";
import { classifyAiError, type AiFailCode } from "@/lib/ai/errors";
import type { ModelHandle } from "@/lib/ai/model";
import type { Draft, Source } from "@/lib/marketing/editions";
import type { Channel } from "@/lib/marketing/types";
import { ADAPT_INSTRUCTIONS, buildAdaptPrompt } from "@/lib/prompts/adapt-channel";

const draftSchema = z.object({ title: z.string(), parts: z.array(z.string()), caption: z.string(), hashtags: z.array(z.string()) });
export const ADAPT_SOURCE_CHARS = 12_000; // 한 번에 넘기는 원본 길이
export const ADAPT_MAX_OUTPUT_TOKENS = 6000;
export const ADAPT_TIMEOUT_MS = 60_000;

// 앞에서부터 upto 문단까지. 너무 길면 한도 안에 드는 문단까지만 싣는다
export function adaptText(src: Source, upto: number): string {
  const out: string[] = [];
  let n = 0;
  for (const p of src.paragraphs.slice(0, Math.max(0, upto))) {
    if (out.length && n + p.length > ADAPT_SOURCE_CHARS) break;
    out.push(p.slice(0, ADAPT_SOURCE_CHARS));
    n += p.length;
  }
  return out.join("\n\n") || src.intro.slice(0, ADAPT_SOURCE_CHARS);
}

export async function runAdapt(handle: ModelHandle, channel: Channel, src: Source, text: string, style: string): Promise<{ ok: true; draft: Draft } | { ok: false; code: AiFailCode }> {
  try {
    const r = await generateText({
      model: handle.model,
      instructions: ADAPT_INSTRUCTIONS,
      prompt: buildAdaptPrompt(channel, src, text, style),
      output: Output.object({ schema: draftSchema }),
      maxRetries: 0,
      maxOutputTokens: ADAPT_MAX_OUTPUT_TOKENS,
      timeout: { totalMs: ADAPT_TIMEOUT_MS },
    });
    const draft = draftSchema.parse(r.output);
    return draft.parts.some((p) => p.trim()) ? { ok: true, draft } : { ok: false, code: "schema" };
  } catch (e) {
    const { code, status } = classifyAiError(e);
    console.error("[ai] 각색 호출 실패", { channel, code, status }); // 키와 작품 글은 남기지 않는다
    return { ok: false, code };
  }
}
