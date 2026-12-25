// POST /v1/chat/hint (REQ-011)
import { z } from "zod";
import { ApiError } from "../errors";
import { buildHint } from "../prompts/build";
import type { LlmProvider } from "../providers/llm";
import type { HintRequest } from "../validate";
import { HANGUL_RE } from "./common";
import { BUDGETS, RetryDeps, withRetry } from "./retry";

const HintOut = z.object({ hints: z.array(z.object({ en: z.string().min(1), ko: z.string().optional() })) });

export async function handleHint(req: HintRequest, provider: LlmProvider, model: string, deps?: RetryDeps) {
  const p = buildHint(req);
  const raw = await withRetry(
    (timeoutMs) => provider.generateJson<unknown>({ system: p.systemInstruction, contents: p.contents, schema: p.responseSchema, model, timeoutMs }),
    BUDGETS.hint,
    deps,
  );
  const out = HintOut.safeParse(raw);
  if (!out.success) throw new ApiError("UPSTREAM_BAD_OUTPUT");
  const hints = out.data.hints
    .filter((h) => !HANGUL_RE.test(h.en))
    .slice(0, 2)
    .map((h) => (req.koreanHelp && h.ko ? { en: h.en, ko: h.ko } : { en: h.en }));
  if (!hints.length) throw new ApiError("UPSTREAM_BAD_OUTPUT");
  return { hints };
}
