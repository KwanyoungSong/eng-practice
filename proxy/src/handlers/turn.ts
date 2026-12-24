// POST /v1/chat/turn (REQ-008, 010)
import { z } from "zod";
import { ApiError } from "../errors";
import { buildTurn } from "../prompts/build";
import type { LlmProvider } from "../providers/llm";
import type { TurnRequest } from "../validate";
import { HANGUL_RE, TIMEOUTS } from "./common";

const TurnOut = z.object({ reply: z.string().min(1), shouldEnd: z.boolean(), clarification: z.boolean(), sayThis: z.string().nullable().optional() });
export type TurnResponse = { reply: string; shouldEnd: boolean; clarification: boolean; sayThis: string | null };

export async function handleTurn(req: TurnRequest, provider: LlmProvider, model: string): Promise<TurnResponse> {
  const lastTurn = req.turnIndex >= req.scenario.maxTurns;
  for (let attempt = 0; attempt < 2; attempt++) {
    const p = buildTurn({ ...req, englishOnlyRetry: attempt > 0 });
    const raw = await provider.generateJson<unknown>({ system: p.systemInstruction, contents: p.contents, schema: p.responseSchema, model, timeoutMs: TIMEOUTS.turn });
    const out = TurnOut.safeParse(raw);
    if (!out.success) throw new ApiError("UPSTREAM_BAD_OUTPUT");
    if (HANGUL_RE.test(out.data.reply)) continue; // 한글 포함 → 1회 재시도
    const sayThis = req.level === "BEG" && out.data.sayThis && !HANGUL_RE.test(out.data.sayThis) ? out.data.sayThis : null;
    return { reply: out.data.reply, shouldEnd: lastTurn ? true : out.data.shouldEnd, clarification: out.data.clarification, sayThis };
  }
  throw new ApiError("UPSTREAM_BAD_OUTPUT", "Reply contained Korean");
}
