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

/** final 턴의 응답이 질문뿐일 때 대신 보내는 인사 (iter-04 ADR-028) */
export const FINAL_GOODBYE = "Okay, thanks! Bye for now!";

export const hasQuestion = (s: string) => /[?？]/.test(s);

/** 문장 끝 부호(+ 닫는 따옴표·괄호) 다음의 공백 */
const SENTENCE_GAP_RE = /(?<=[.!?…？]["'”’)]*)\s+/;
const TITLE_RE = /\b(?:Mr|Mrs|Ms|Dr|St)\.$/i;
/** a.m. / p.m. / U.S. / J. */
const INITIALS_RE = /(?<![A-Za-z])(?:[A-Za-z]\.)+$/;
const QUESTION_START_RE =
  /^["'“‘(]*(?:(?:who|what|when|where|why|which|whose|how|is|are|am|was|were|do|does|did|can|could|will|would|shall|should|may|might)(?:n['’]t)?\b|won['’]t\b|shan['’]t\b|have(?:n['’]t)?\s+(?:you|we|they|I)\b)/i;

/** 잘린 두 조각이 사실은 한 문장인가 (iter-04 30-design §6 표) */
const sameSentence = (cur: string, next: string) =>
  TITLE_RE.test(cur) || (/[."'”’)]$/.test(cur) && /^[a-z0-9]/.test(next)) || (INITIALS_RE.test(cur) && QUESTION_START_RE.test(cur));

/** 물음표가 든 문장을 모두 지운다. 남는 문장이 없으면 "" */
export function removeQuestions(reply: string): string {
  const sentences: string[] = [];
  for (const part of reply.trim().split(SENTENCE_GAP_RE)) {
    const cur = sentences[sentences.length - 1];
    if (cur !== undefined && sameSentence(cur, part)) sentences[sentences.length - 1] = `${cur} ${part}`;
    else sentences.push(part);
  }
  return sentences.filter((x) => !hasQuestion(x)).join(" ");
}

/** 불변 조건: shouldEnd=true 로 나가는 reply 에는 물음표가 없다 (iter-04 ADR-028) */
export function closeReply(reply: string, shouldEnd: boolean, final: boolean): { reply: string; shouldEnd: boolean } {
  if (!final && !shouldEnd) return { reply, shouldEnd: false };
  if (!hasQuestion(reply)) return { reply, shouldEnd: true };
  const rest = removeQuestions(reply);
  if (rest) return { reply: rest, shouldEnd: true };
  return final ? { reply: FINAL_GOODBYE, shouldEnd: true } : { reply, shouldEnd: false };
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
