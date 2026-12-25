// POST /v1/chat/turn (REQ-008, 010)
import { z } from "zod";
import { ApiError } from "../errors";
import { buildTurn } from "../prompts/build";
import type { LlmProvider } from "../providers/llm";
import { turnPhase } from "../prompts/phase";
import { MAX_REPLY, TurnRequest } from "../validate";
import { HANGUL_RE, TIMEOUTS } from "./common";

const TurnOut = z.object({ reply: z.string().min(1), shouldEnd: z.boolean(), clarification: z.boolean(), sayThis: z.string().nullable().optional() });
export type TurnResponse = { reply: string; shouldEnd: boolean; clarification: boolean; sayThis: string | null };

/** 약어 뒤 마침표는 문장 끝이 아니다 */
const ABBREV_RE = /\b(?:Mr|Mrs|Ms|Dr|St|a\.m|p\.m)\.$/i;

/** 끝에서부터 물음표로 끝나는 문장을 지운다. 문장이 1개만 남으면 멈춘다 (마지막 턴, iter-02 30-design §6) */
export function stripTrailingQuestion(reply: string): string {
  const sentences: string[] = [];
  let cur = "";
  for (const part of reply.trim().split(/(?<=[.!?…]["'”’)]*)\s+/)) {
    cur = cur ? `${cur} ${part}` : part;
    if (ABBREV_RE.test(cur)) continue;
    sentences.push(cur);
    cur = "";
  }
  if (cur) sentences.push(cur);
  while (sentences.length > 1 && /\?[!?"'”’)]*$/.test(sentences[sentences.length - 1])) sentences.pop();
  return sentences.join(" ");
}

export async function handleTurn(req: TurnRequest, provider: LlmProvider, model: string): Promise<TurnResponse> {
  const final = turnPhase(req.turnIndex, req.scenario.maxTurns) === "final";
  for (let attempt = 0; attempt < 2; attempt++) {
    const p = buildTurn({ ...req, englishOnlyRetry: attempt > 0 });
    const raw = await provider.generateJson<unknown>({ system: p.systemInstruction, contents: p.contents, schema: p.responseSchema, model, timeoutMs: TIMEOUTS.turn });
    const out = TurnOut.safeParse(raw);
    if (!out.success) throw new ApiError("UPSTREAM_BAD_OUTPUT");
    if (HANGUL_RE.test(out.data.reply)) continue; // 한글 포함 → 1회 재시도
    if (out.data.reply.length > MAX_REPLY) throw new ApiError("UPSTREAM_BAD_OUTPUT", "Reply too long");
    const sayThis = req.level === "BEG" && out.data.sayThis && !HANGUL_RE.test(out.data.sayThis) ? out.data.sayThis : null;
    return { reply: final ? stripTrailingQuestion(out.data.reply) : out.data.reply, shouldEnd: final ? true : out.data.shouldEnd, clarification: out.data.clarification, sayThis };
  }
  throw new ApiError("UPSTREAM_BAD_OUTPUT", "Reply contained Korean");
}
