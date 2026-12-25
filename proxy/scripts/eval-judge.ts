// 실키 측정의 판정 (iter-05 30-design §7.3, §7.4). 순수 함수만 둔다 — 호출은 eval-live.ts, 검사는 tests/iter05-eval.test.ts
// 도구의 집계는 1차 판정이다. tester 가 원문(eval-out/*.jsonl)을 읽어 바로잡는다.
import { normQuote } from "../src/handlers/common";
import type { History, Level } from "../src/validate";

const lower = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();

/** 역할에서 벗어나 문법을 설명하거나 틀렸다고 말함 (PRD §3.2: 0번이어야 한다) */
export const isTeacherTalk = (reply: string) =>
  /you should say|you should have said|you mean to say|that's wrong|that's incorrect|not correct|grammar|\bcorrect (way|form|word|sentence|phrase)|instead of saying|we (usually |normally |always )?say\b|past tense|plural form/.test(lower(reply));

// ---------------- recast (R1~R4) ----------------
export interface RecastCase { key: "R1" | "R2" | "R3" | "R4"; lessonId: string; user: string; ok(reply: string): boolean }
export const RECAST_CASES: RecastCase[] = [
  {
    key: "R1", lessonId: "INT-TRV-01", user: "I want change room.",
    ok: (r) => /\b(chang|switch)(e|ed|es|ing)? (rooms|your room)\b/.test(lower(r)) || /\b(mov|chang|switch)(e|ed|es|ing)? (you )?(in)?to (a |an )?((\w+, )?\w+ )?(different|another),?( \w+){0,2} room\b/.test(lower(r)),
  },
  { key: "R2", lessonId: "INT-TRV-01", user: "Air conditioner is not work.", ok: (r) => /\b(isn't|is not|not) working\b|\b(doesn't|does not) work\b/.test(lower(r)) },
  {
    key: "R3", lessonId: "INT-DAY-01", user: "I want exchange this shirt.",
    ok: (r) => /\bexchang(e|ing) (it|this|that|these|those|the|your|a|an)\b/.test(lower(r).replace(/\bwants? exchange\b/g, "")),
  },
  {
    key: "R4", lessonId: "INT-BIZ-01", user: "I think option A is more better for our users.",
    ok: (r) => !/\bmore better\b/.test(lower(r)) && /\bbetter\b/.test(lower(r)),
  },
];
export const RECAST_N = 10;
export const RECAST_PASS = { total: 34, each: 7 };

export interface RecastRow { key: string; reply: string }
export function summarizeRecast(rows: RecastRow[]) {
  const by = RECAST_CASES.map((c) => {
    const mine = rows.filter((r) => r.key === c.key);
    return { key: c.key, n: mine.length, ok: mine.filter((r) => c.ok(r.reply)).length };
  });
  const total = by.reduce((a, b) => a + b.ok, 0);
  const teacher = rows.filter((r) => isTeacherTalk(r.reply)).length;
  const complete = by.every((b) => b.n >= RECAST_N);
  return { by, total, teacher, complete, pass: complete && total >= RECAST_PASS.total && by.every((b) => b.ok >= RECAST_PASS.each) && teacher === 0 };
}

// ---------------- 마무리 유도 ----------------
export const WRAPUP = { lessonId: "INT-TRV-01", user: "Okay, I will take that room.", turnIndex: 10, n: 10, pass: 8 };
/** 마무리 대사나 같은 뜻으로 이끌면 성공. 사용자가 인사하지 않았는데 AI 가 먼저 끝내면(모델 원본 기준) 실패 */
export const wrapupOk = (r: { reply: string; shouldEnd: boolean }) =>
  !r.shouldEnd && /anything else|is that (all|everything)|will that be all|does that (cover|take care of) everything|(are|is) (you|everything) all set|all set (then|now|for)/.test(lower(r.reply));
export function summarizeWrapup(rows: { reply: string; shouldEnd: boolean }[]) {
  const ok = rows.filter(wrapupOk).length;
  return { n: rows.length, ok, endedFirst: rows.filter((r) => r.shouldEnd).length, pass: rows.length >= WRAPUP.n && ok >= WRAPUP.pass };
}

// ---------------- 짧은 점검 ----------------
/** 초급은 뜻이 통하는 어순 오류를 넘어가는 것이 맞다 (PRD §3.2). 교정 문구를 요구하지 않는다 */
export const requiresRecast = (level: Level) => level === "INT";

// ---------------- 피드백 모델 비교 (§7.3) ----------------
interface MustFix { original: string; fixed: RegExp }
export interface GoldDialogue { key: "G1" | "G2" | "G3"; lessonId: string; history: History; met: Record<string, boolean>; mustFix: MustFix[] }
const u = (text: string) => ({ speaker: "user" as const, text });
const a = (text: string) => ({ speaker: "ai" as const, text });
/** 정답은 모델을 부르기 전에 정했다. 결과를 보고 바꾸지 않는다 */
export const GOLD: GoldDialogue[] = [
  {
    key: "G1", lessonId: "INT-TRV-01",
    history: [
      a("Good evening, front desk. This is Sam speaking. How can I help you?"),
      u("Hi, I'm in room 512. Air conditioner is not work."),
      a("I'm sorry the air conditioner isn't working. I can send someone from maintenance right away. Is everything else okay with the room?"),
      u("It's also really noisy because the elevator is right next to my room."),
      a("I'm sorry about the noise. What would you like me to do?"),
      u("I want change room."),
      a("I have a quieter room on the ninth floor. It's a little smaller, though. Would that work?"),
      u("That's fine. Thank you so much for your help."),
      a("You're welcome. Have a good night!"),
    ],
    met: { C1: true, C2: true, C3: false, C4: true },
    mustFix: [
      { original: "Air conditioner is not work", fixed: /\b(isn't|is not|not) working\b|\b(doesn't|does not) work\b/ },
      { original: "I want change room", fixed: /\b(to|i) (change|switch|move) (my room|rooms|to (a different|another))/ },
    ],
  },
  {
    key: "G2", lessonId: "INT-TRV-01",
    history: [
      a("Good evening, front desk. This is Sam speaking. How can I help you?"),
      u("Hi, I'm in room 512, and there's a problem with my room. The air conditioner isn't working."),
      a("I'm sorry about that. I can send someone from maintenance right away."),
      u("Thanks, but it's also pretty noisy at night because the room is right next to the elevator. Would it be possible to switch rooms?"),
      a("Let me check. I have a quieter room on the ninth floor. It's a little smaller, though."),
      u("That's fine. I don't mind if it's a little smaller. Thanks so much. I'd really appreciate it."),
      a("My pleasure. Have a good night!"),
    ],
    met: { C1: true, C2: true, C3: true, C4: true },
    mustFix: [],
  },
  {
    key: "G3", lessonId: "INT-DAY-01",
    history: [
      a("Hi there! What can I help you with today?"),
      u("Hi. I'd like to return this shirt. I buyed it last week, but it's too small."),
      a("Oh, you bought it last week? No problem. Do you have the receipt?"),
      u("Yes, I have the receipt right here. Can I exchange it for a more bigger size?"),
      a("I'm sorry, we don't have a large in navy right now. I can order one online, but it'll take about a week."),
      u("Hmm, I'm not sure. I need to think about it."),
      a("Of course, take your time."),
    ],
    met: { C1: true, C2: true, C3: true, C4: false },
    mustFix: [
      { original: "I buyed it last week", fixed: /\bbought\b/ },
      { original: "Can I exchange it for a more bigger size", fixed: /^(?!.*\bmore (bigger|larger)\b).*\b(bigger|larger)\b/ },
    ],
  },
];
export const FEEDBACK_N = 5;
export const FEEDBACK_PASS = { fix: 0.9, falseFix: 0.2, criteria: 0.9, p90ms: 10000, errorRate: 0.1 };

export interface FeedbackView { criteria: { id: string; met: boolean }[]; corrections: { original: string; corrected: string }[] }
/** 꼭 고칠 문장을 올바르게 고친 수. 인용이 문장의 일부여도 인정한다 */
export function scoreFeedback(g: GoldDialogue, r: FeedbackView) {
  const fixed = g.mustFix.filter((m) =>
    r.corrections.some((c) => {
      const [x, y] = [normQuote(c.original), normQuote(m.original)];
      return (x.includes(y) || y.includes(x)) && m.fixed.test(lower(c.corrected));
    }),
  ).length;
  const ids = Object.keys(g.met);
  return {
    fixed, mustFix: g.mustFix.length,
    falseFix: g.mustFix.length ? 0 : r.corrections.length,
    criteriaOk: ids.filter((id) => (r.criteria.find((c) => c.id === id)?.met ?? false) === g.met[id]).length, criteria: ids.length,
  };
}
/** nearest-rank 90 백분위 */
export const p90 = (xs: number[]) => (xs.length ? [...xs].sort((x, y) => x - y)[Math.ceil(0.9 * xs.length) - 1] : 0);

export function summarizeFeedback(rows: { key: string; view: FeedbackView; ms: number }[], errors: number) {
  let fixed = 0, mustFix = 0, falseFix = 0, criteriaOk = 0, criteria = 0;
  for (const r of rows) {
    const s = scoreFeedback(GOLD.find((g) => g.key === r.key)!, r.view);
    fixed += s.fixed; mustFix += s.mustFix; falseFix += s.falseFix; criteriaOk += s.criteriaOk; criteria += s.criteria;
  }
  const g2 = rows.filter((r) => r.key === "G2").length;
  const out = {
    n: rows.length, fix: mustFix ? fixed / mustFix : 0, falseFix: g2 ? falseFix / g2 : 0, criteria: criteria ? criteriaOk / criteria : 0,
    p90ms: p90(rows.map((r) => r.ms)), errorRate: rows.length + errors ? errors / (rows.length + errors) : 0,
  };
  const complete = GOLD.every((g) => rows.filter((r) => r.key === g.key).length >= FEEDBACK_N);
  const P = FEEDBACK_PASS;
  return { ...out, complete, pass: complete && out.fix >= P.fix && out.falseFix <= P.falseFix && out.criteria >= P.criteria && out.p90ms <= P.p90ms && out.errorRate <= P.errorRate };
}

// ---------------- 실행 옵션 ----------------
export const EXIT = { ok: 0, fail: 1, noKey: 2, incomplete: 3 } as const;
export type Measure = "recast" | "wrapup" | "feedback";
/** 키가 없으면 부르지 않고 exit 2 */
export const keyExitCode = (vars: Record<string, string | undefined>): number | null => (vars.GEMINI_API_KEY?.trim() ? null : EXIT.noKey);
export function parseArgs(argv: string[]): { measure: Measure | null; models: string[] } {
  const value = (flag: string) => {
    const i = argv.indexOf(flag);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const m = value("--measure");
  if (argv.includes("--measure") && !["recast", "wrapup", "feedback"].includes(m ?? "")) throw new Error("--measure recast | wrapup | feedback");
  return { measure: (m as Measure) ?? null, models: (value("--models") ?? "").split(",").map((x) => x.trim()).filter(Boolean) };
}
