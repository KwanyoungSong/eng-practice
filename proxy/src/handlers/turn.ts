// POST /v1/chat/turn (REQ-008, 010)
import { z } from "zod";
import { ApiError } from "../errors";
import { buildTurn } from "../prompts/build";
import type { LlmProvider } from "../providers/llm";
import { turnPhase } from "../prompts/phase";
import { MAX_REPLY, TurnRequest } from "../validate";
import { HANGUL_RE } from "./common";
import { BUDGETS, KoreanReplyError, RetryDeps, withRetry } from "./retry";

/** recast 등 앱에 보내지 않는 필드는 zod 가 버린다. 없어도, null 이어도 정상이다 (iter-05 §7.1) */
const TurnOut = z.object({ reply: z.string().min(1), shouldEnd: z.boolean(), clarification: z.boolean(), sayThis: z.string().nullable().optional() });
export type TurnResponse = { reply: string; shouldEnd: boolean; clarification: boolean; sayThis: string | null };

/** final 턴의 응답이 질문뿐일 때 대신 보내는 인사 (iter-04 ADR-028) */
export const FINAL_GOODBYE = "Okay, thanks! Bye for now!";
/** 끝내는 응답에 인사가 없을 때 뒤에 붙이는 말 (iter-05 ADR-038) */
export const CLOSING_LINE = "Take care! Bye for now!";

/** 인사로 보는 표현 (iter-05 §6.2 목록 그대로) */
const GOODBYE_RE = new RegExp(
  [
    "bye", "goodbye", "good night", "see you", "talk to you (?:soon|later)", "safe travels", "take care(?!\\s+of\\b)",
    "have an? (?:good|great|nice|lovely|wonderful) (?:day|evening|night|trip|stay|flight|weekend|time|one)",
    "enjoy your (?:stay|trip|meal|evening|day|flight)",
  ].map((x) => `\\b${x.replace(/ /g, "\\s+")}\\b`).join("|"),
  "i",
);
export const hasGoodbye = (s: string) => GOODBYE_RE.test(s);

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

/**
 * 끝내는 응답 규칙 (iter-05 ADR-038, 30-design §6.2 표의 줄 번호).
 * 불변 조건: shouldEnd=true 로 나가는 reply 에는 물음표가 없고, 인사가 있고, 비어 있지 않고, MAX_REPLY 이하다.
 */
export function closeReply(reply: string, shouldEnd: boolean, final: boolean): { reply: string; shouldEnd: boolean } {
  if (!final && !shouldEnd) return { reply, shouldEnd: false }; // 1
  const asked = hasQuestion(reply);
  const rest = asked ? removeQuestions(reply) : reply;
  if (hasGoodbye(rest)) return { reply: rest, shouldEnd: true }; // 2
  if (!final && asked) return { reply, shouldEnd: false }; // 5
  const closed = `${rest} ${CLOSING_LINE}`;
  return { reply: rest.trim() && closed.length <= MAX_REPLY ? closed : FINAL_GOODBYE, shouldEnd: true }; // 3·4·6
}

export async function handleTurn(req: TurnRequest, provider: LlmProvider, model: string, deps?: RetryDeps): Promise<TurnResponse> {
  const final = turnPhase(req.turnIndex, req.scenario.maxTurns) === "final";
  const callOnce = async (timeoutMs: number, prev?: unknown) => {
    const p = buildTurn({ ...req, englishOnlyRetry: prev instanceof KoreanReplyError });
    const raw = await provider.generateJson<unknown>({ system: p.systemInstruction, contents: p.contents, schema: p.responseSchema, model, timeoutMs });
    const out = TurnOut.safeParse(raw);
    if (!out.success) throw new ApiError("UPSTREAM_BAD_OUTPUT");
    if (HANGUL_RE.test(out.data.reply)) throw new KoreanReplyError();
    return out.data;
  };
  const out = await withRetry(callOnce, BUDGETS.turn, deps);
  if (out.reply.length > MAX_REPLY) throw new ApiError("UPSTREAM_BAD_OUTPUT", "Reply too long");
  const sayThis = req.level === "BEG" && out.sayThis && !HANGUL_RE.test(out.sayThis) ? out.sayThis : null;
  return { ...closeReply(out.reply, out.shouldEnd, final), clarification: out.clarification, sayThis };
}
