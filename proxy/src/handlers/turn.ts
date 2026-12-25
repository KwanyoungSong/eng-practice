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

/** 닫는 따옴표·괄호를 빼고 물음표로 끝나는가 */
export const endsWithQuestion = (s: string) => /\?[!?"'”’)]*$/.test(s.trim());

/** 끝에서부터 물음표로 끝나는 문장을 지운다. 문장이 1개만 남으면 멈춘다 (대화를 끝내는 응답, iter-03 30-design §6) */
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
  while (sentences.length > 1 && endsWithQuestion(sentences[sentences.length - 1])) sentences.pop();
  return sentences.join(" ");
}

/** 대화를 끝내는 응답에는 질문이 없다 (iter-03 ADR-022). 12턴 전에 질문 한 문장뿐이면 끝내지 않는다 */
export function closeReply(reply: string, shouldEnd: boolean, final: boolean): { reply: string; shouldEnd: boolean } {
  if (!final && !shouldEnd) return { reply, shouldEnd: false };
  const stripped = stripTrailingQuestion(reply);
  if (!final && endsWithQuestion(stripped)) return { reply, shouldEnd: false };
  return { reply: stripped, shouldEnd: true };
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
    return { ...closeReply(out.data.reply, out.data.shouldEnd, final), clarification: out.data.clarification, sayThis };
  }
  throw new ApiError("UPSTREAM_BAD_OUTPUT", "Reply contained Korean");
}
