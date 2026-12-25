// iter-05 TASK-098 재시도·종료 응답 / TASK-099 recast 스키마·프롬프트 / TASK-101 피드백 후처리
import { describe, expect, it } from "vitest";
import { createApp } from "../src/router";
import { FakeProvider } from "../src/providers/fake";
import { GeminiProvider } from "../src/providers/gemini";
import { GenerateRequest, LlmProvider, ProviderError } from "../src/providers/llm";
import { BUDGETS, withRetry } from "../src/handlers/retry";
import { closeReply, CLOSING_LINE, FINAL_GOODBYE, hasGoodbye, hasQuestion } from "../src/handlers/turn";
import { UNUSED_TARGET_KO } from "../src/handlers/feedback";
import { buildFeedback, buildTurn } from "../src/prompts/build";
import { TURN_SCHEMA } from "../src/prompts/schemas";
import { MAX_REPLY } from "../src/validate";
import { ENV, HISTORY, req, SCENARIO, turnBody } from "./fixtures";
import lesson from "../../app/content/lessons/INT-TRV-01.json";

/** 가짜 시계: 시간은 제공자와 sleep 이 돌린다 */
class FakeTime {
  t = 0;
  sleeps: number[] = [];
  now = () => this.t;
  sleep = async (ms: number) => {
    this.sleeps.push(ms);
    this.t += ms;
  };
}
type Step = { ms: number; out: unknown };
/** 정해진 시간이 걸린다. 제한 시간을 넘으면 그 시각에 UPSTREAM_TIMEOUT */
class TimedProvider implements LlmProvider {
  readonly id = "timed";
  calls: GenerateRequest[] = [];
  constructor(private time: FakeTime, private steps: Step[]) {}
  async generateJson<T>(r: GenerateRequest): Promise<T> {
    this.calls.push(r);
    const s = this.steps.shift();
    if (!s) throw new Error("no step");
    this.time.t += Math.min(s.ms, r.timeoutMs);
    if (s.ms > r.timeoutMs) throw new ProviderError("UPSTREAM_TIMEOUT");
    if (s.out instanceof ProviderError) throw s.out;
    return s.out as T;
  }
}
const reply = (r: string, extra = {}) => ({ reply: r, shouldEnd: false, clarification: false, sayThis: null, ...extra });
const e503 = () => new ProviderError("UPSTREAM_ERROR", "status 503", undefined, 503);
const base = { lessonId: "INT-TRV-01", level: "INT", scenario: SCENARIO };
const fbOut = (over = {}) => ({ criteria: [], goodPoint: { quote: null, explanationKo: "좋아요" }, corrections: [], noCorrectionAlternative: { en: "Thanks a lot.", explanationKo: "x" }, ...over });
const ROUTES = [
  { path: "/v1/chat/turn", body: turnBody(), out: reply("Sure, I can help."), budget: BUDGETS.turn, app: 10000 },
  { path: "/v1/chat/hint", body: { ...base, koreanHelp: true, targetExpressions: [], history: HISTORY }, out: { hints: [{ en: "Hello there." }] }, budget: BUDGETS.hint, app: 10000 },
  { path: "/v1/feedback", body: { ...base, history: HISTORY, hintsUsed: 0 }, out: fbOut(), budget: BUDGETS.feedback, app: 18000 },
];
const run = async (path: string, body: unknown, steps: Step[]) => {
  const time = new FakeTime();
  const p = new TimedProvider(time, steps);
  const logs: any[] = [];
  const res = await createApp({ provider: () => p, retry: time, log: (e) => logs.push(e) }).fetch(req(path, body), ENV);
  return { status: res.status, body: (await res.json()) as any, calls: p.calls, time, logs };
};

describe("TASK-098 withRetry", () => {
  it.each(ROUTES)("$path: 503 → 성공이면 200, 호출 2번, 300ms 쉼, 2차 제한은 남은 시간 전부", async ({ path, body, out, budget }) => {
    const r = await run(path, body, [{ ms: 400, out: e503() }, { ms: 900, out }]);
    expect([r.status, r.calls.length, r.time.sleeps]).toEqual([200, 2, [300]]);
    expect(r.calls.map((c) => c.timeoutMs)).toEqual([budget.firstMs, budget.totalMs - 700]);
    expect(r.logs).toEqual([{ path, status: 200, ms: expect.any(Number), attempts: 2 }]);
  });
  it.each(ROUTES)("$path: 503 두 번 → 502, 시간 초과 두 번 → 504. 전체 상한을 넘지 않음", async ({ path, body, budget, app }) => {
    const a = await run(path, body, [{ ms: 10, out: e503() }, { ms: 10, out: e503() }]);
    expect([a.status, a.body.error.code, a.calls.length]).toEqual([502, "UPSTREAM_ERROR", 2]);
    const b = await run(path, body, [{ ms: 99999, out: null }, { ms: 99999, out: null }]);
    expect([b.status, b.body.error.code, b.calls.length]).toEqual([504, "UPSTREAM_TIMEOUT", 2]);
    expect(b.time.t).toBe(budget.totalMs);
    expect(budget.totalMs).toBeLessThan(app);
  });
  it.each([
    ["RATE_LIMITED", new ProviderError("RATE_LIMITED"), 429],
    ["QUOTA_EXCEEDED", new ProviderError("QUOTA_EXCEEDED"), 429],
    ["UPSTREAM_BAD_OUTPUT", new ProviderError("UPSTREAM_BAD_OUTPUT"), 502],
    ["4xx", new ProviderError("UPSTREAM_ERROR", "status 404", undefined, 404), 502],
    ["형식이 틀린 출력", { foo: 1 }, 502],
  ])("%s 는 다시 부르지 않음", async (_n, out, status) => {
    for (const { path, body } of ROUTES) {
      const r = await run(path, body, [{ ms: 10, out }]);
      expect([path, r.status, r.calls.length]).toEqual([path, status, 1]);
    }
  });
  it("한국어 → 한국어 502, 한국어 → 503 이면 더 부르지 않고 마지막 오류", async () => {
    const ko = { ms: 1000, out: reply("네, 알겠습니다") };
    const a = await run("/v1/chat/turn", turnBody(), [ko, ko]);
    expect([a.status, a.body.error.code, a.calls.length]).toEqual([502, "UPSTREAM_BAD_OUTPUT", 2]);
    const b = await run("/v1/chat/turn", turnBody(), [ko, { ms: 10, out: e503() }]);
    expect([b.status, b.body.error.code, b.calls.length]).toEqual([502, "UPSTREAM_ERROR", 2]);
    const c = await run("/v1/chat/turn", turnBody(), [{ ms: 10, out: e503() }, ko]);
    expect([c.body.error.code, c.calls.length]).toEqual(["UPSTREAM_BAD_OUTPUT", 2]);
    expect(c.calls[1].system).not.toContain("Your previous reply contained Korean"); // 503 뒤에는 붙이지 않는다
  });
  it("남은 시간이 2500ms 미만이면 다시 하지 않음 (경계 2500은 다시 함)", async () => {
    for (const [spent, calls] of [[6000, 2], [6001, 1]]) {
      const time = new FakeTime();
      let n = 0;
      const p = withRetry(async () => { n++; if (n === 1) { time.t += spent; throw e503(); } return "ok"; }, { totalMs: 8500, firstMs: 7000 }, time);
      expect(await p.catch((e) => e.code)).toBe(calls === 2 ? "ok" : "UPSTREAM_ERROR");
      expect(n).toBe(calls);
    }
  });
  it("성질: 1·2차 시간과 결과의 모든 조합에서 전체 상한 이하, 호출 2번 이하", async () => {
    const times = [0, 1, 2499, 4999, 5000, 5001, 8199, 8500, 60000];
    const outs = [e503(), new ProviderError("RATE_LIMITED"), reply("안녕"), reply("Sure.")];
    for (const t1 of times) for (const t2 of times) for (const o1 of outs) for (const o2 of outs) {
      const r = await run("/v1/chat/turn", turnBody(), [{ ms: t1, out: o1 }, { ms: t2, out: o2 }]);
      if (r.time.t > 8500 || r.calls.length > 2) throw new Error(`${t1}/${t2}: ${r.time.t}ms, ${r.calls.length}번`);
    }
  });
  it("Gemini: 머리글만 오고 본문이 멈춰도 제한 시간에 끊는다", async () => {
    const g = new GeminiProvider("K", async (_u, init) => new Response(new ReadableStream({ start: (c) => init!.signal!.addEventListener("abort", () => c.error(new Error("aborted"))) }), { status: 200 }));
    const e = await g.generateJson({ system: "", contents: [], schema: {}, model: "m", timeoutMs: 20 }).catch((x) => x as ProviderError) as ProviderError;
    expect(e.code).toBe("UPSTREAM_TIMEOUT");
  });
});

describe("TASK-098 종료 응답 규칙 (§6.2)", () => {
  const long = "a".repeat(MAX_REPLY - 5) + ".";
  it.each([
    ["1", "What time?", false, false, "What time?", false],
    ["1 (인사가 있어도)", "Bye!", false, false, "Bye!", false],
    ["2 12턴", "Good night! Anything else?", false, true, "Good night!", true],
    ["2 조기", "See you! Okay?", true, false, "See you!", true],
    ["3 빈 응답", "Anything else?", false, true, FINAL_GOODBYE, true],
    ["3 길이", long, true, true, FINAL_GOODBYE, true],
    ["4", "Your room is ready.", false, true, `Your room is ready. ${CLOSING_LINE}`, true],
    ["5", "Your room is ready. Is that okay?", true, false, "Your room is ready. Is that okay?", false],
    ["6", "Your room is ready.", true, false, `Your room is ready. ${CLOSING_LINE}`, true],
    ["6 길이", long, true, false, FINAL_GOODBYE, true],
    // §6.2 예시 4줄
    ["예시 1", "Room service breakfast is available. Anything else?", true, true, "Room service breakfast is available. Take care! Bye for now!", true],
    ["예시 2", "Enjoy your stay! Is that all?", true, false, "Enjoy your stay!", true],
    ["예시 3", "Sure. What time?", true, false, "Sure. What time?", false],
    ["예시 4", "I'll take care of it.", true, true, "I'll take care of it. Take care! Bye for now!", true],
  ])("규칙 %s", (_n, text, end, final, outText, outEnd) => expect(closeReply(text, end, final)).toEqual({ reply: outText, shouldEnd: outEnd }));
  it("인사로 보는 표현 / 보지 않는 표현", () => {
    for (const s of ["Bye.", "GOODBYE!", "Good night.", "See you Friday.", "Talk to you soon.", "Talk to you later!", "Safe travels!", "Take care!", "Have a great trip!", "Have a nice evening.", "Have a wonderful one!", "Enjoy your meal.", "Enjoy your flight!"])
      expect([s, hasGoodbye(s)]).toEqual([s, true]);
    for (const s of ["I see your point.", "You have a great view.", "Good evening.", "I'll take care of that.", "Enjoy your new job.", "Have a seat.", "The goodbyes are hard."]) expect([s, hasGoodbye(s)]).toEqual([s, false]);
  });
  it("성질: 끝내는 응답에는 물음표가 없고, 인사가 있고, 비어 있지 않고, 1000자 이하", () => {
    const parts = ["Good night!", "I'll take care of it.", "Anything else?", "Is it at 3 p.m. Pacific time?", "Thanks", "Take care.", "“Ready?”", "Okay.", "x".repeat(480) + ".", " ", "pacific time？"];
    let ended = 0;
    for (const a of parts) for (const b of parts) for (const c of ["", ...parts]) for (const end of [true, false]) for (const final of [true, false]) {
      const text = `${a} ${b} ${c}`.slice(0, MAX_REPLY);
      const r = closeReply(text, end, final);
      if (final && !r.shouldEnd) throw new Error(text);
      if (!r.shouldEnd) expect(r.reply).toBe(text);
      else if (ended++, hasQuestion(r.reply) || !hasGoodbye(r.reply) || !r.reply.trim() || r.reply.length > MAX_REPLY) throw new Error(`${JSON.stringify(text)} → ${JSON.stringify(r.reply)}`);
    }
    expect(ended).toBeGreaterThan(1000);
  });
});

describe("TASK-099 recast", () => {
  const sys = (turnIndex: number, level: "BEG" | "INT" | "ADV" = "INT") => buildTurn({ level, scenario: SCENARIO, history: HISTORY.slice(0, 1), userText: "Hi", turnIndex }).systemInstruction;
  it("recast 는 첫 필드이고 앱 응답에는 없다. 없거나 null 이어도 정상", async () => {
    const order = ["recast", "reply", "shouldEnd", "clarification", "sayThis"];
    expect(Object.keys(TURN_SCHEMA.properties)).toEqual(order);
    expect(TURN_SCHEMA.propertyOrdering).toEqual(order);
    for (const extra of [{ recast: "change rooms" }, { recast: null }, {}]) {
      const fake = new FakeProvider([reply("Sure.", extra)]);
      const res = await createApp({ provider: () => fake, log: () => {} }).fetch(req("/v1/chat/turn", turnBody()), ENV);
      expect([res.status, await res.json()]).toEqual([200, reply("Sure.")]);
    }
  });
  it("Recast check 절이 # 6 과 # 7 사이에 있고, 측정 문장 R1~R4 와 답이 없다", () => {
    const s = sys(1);
    const block = s.slice(s.indexOf("Recast check"), s.indexOf("# 7. "));
    expect(s.indexOf("# 6. ")).toBeLessThan(s.indexOf("Recast check"));
    expect(block).toContain('"reply" MUST contain that corrected phrase');
    expect(block).not.toMatch(/change|switch|room|conditioner|working|exchang|shirt|option|better/i);
    for (const n of [1, 10, 12]) for (const t of ["I want change room", "Air conditioner is not work", "I want exchange this shirt", "more better"]) expect(sys(n)).not.toContain(t);
  });
  it("INT 는 뜻이 통해도 매번, BEG·ADV 규칙은 그대로", () => {
    expect(sys(1)).toContain("every time, even if the meaning is clear");
    expect(sys(1, "BEG")).toContain("recast only errors that block meaning; let other errors pass.");
    expect(sys(1, "ADV")).toContain("Recast rarely, mainly awkward phrasing or the wrong register.");
  });
  it("10·11번째 턴은 마무리 지시로 끝나고, 1~9·12번째 턴에는 없다", () => {
    for (const n of [10, 11]) {
      const tail = sys(n).slice(sys(n).indexOf("Wrap-up rule."));
      expect(tail).toContain("This comes before every rule above");
      expect(tail).toContain("Do not open a new topic.");
      expect(tail).toContain(SCENARIO.closingPrompt);
      expect(tail.trimEnd().endsWith('do not say goodbye and keep "shouldEnd" false.')).toBe(true);
    }
    for (const n of [1, 9, 12]) expect(sys(n)).not.toContain("Wrap-up rule.");
  });
});

describe("TASK-101 피드백 후처리", () => {
  const said = ["its too noisy.", "I want change room.", "Would it be possible to switch rooms?"];
  const history = [HISTORY[0], ...said.map((text) => ({ speaker: "user" as const, text }))];
  const corr = (original: string, corrected: string) => ({ original, corrected, natural: "Natural one.", meaningKo: "뜻", explanationKo: "설명" });
  const send = async (raw: unknown, over = {}) => {
    const res = await createApp({ provider: () => new FakeProvider([raw]), log: () => {} }).fetch(req("/v1/feedback", { ...base, history, hintsUsed: 0, ...over }), ENV);
    return { status: res.status, body: (await res.json()) as any };
  };
  it("대소문자·문장부호·공백만 다른 교정은 빠지고 its / it's 는 남는다", async () => {
    const r = await send(fbOut({ corrections: [corr("its too noisy.", "Its too noisy!"), corr("I want change room.", "i want  change room"), corr("its too noisy.", "It's too noisy.")] }));
    expect(r.body.corrections.map((c: any) => c.corrected)).toEqual(["It's too noisy."]);
    expect(r.body.noCorrectionAlternative).toBeNull();
  });
  it("모두 빠지고 대안이 없으면 쓰지 않은 첫 목표 표현 (이미 쓴 표현은 건너뜀)", async () => {
    const targetExpressions = [{ en: "Would it be possible to switch rooms?" }, { en: "It's pretty noisy at night." }];
    for (const alt of [null, undefined, { en: "", explanationKo: "x" }, { en: "방 바꾸기", explanationKo: "x" }, { en: 3 }]) {
      const r = await send(fbOut({ corrections: [corr("its too noisy.", "Its too noisy.")], noCorrectionAlternative: alt }), { targetExpressions });
      expect(r).toMatchObject({ status: 200, body: { corrections: [], noCorrectionAlternative: { en: "It's pretty noisy at night.", explanationKo: UNUSED_TARGET_KO } } });
    }
  });
  it("목표 표현도 없거나 모두 썼으면 200 과 null. AI 대안이 있으면 그것이 먼저", async () => {
    expect(await send(fbOut({ noCorrectionAlternative: null }))).toMatchObject({ status: 200, body: { noCorrectionAlternative: null } });
    expect((await send(fbOut({ noCorrectionAlternative: null }), { targetExpressions: [{ en: "Would it be possible to switch rooms?" }] })).body.noCorrectionAlternative).toBeNull();
    expect((await send(fbOut(), { targetExpressions: lesson.targetExpressions })).body.noCorrectionAlternative.en).toBe("Thanks a lot.");
  });
  it("프롬프트: 대소문자·문장부호만 다른 교정 금지", () => {
    expect(buildFeedback({ level: "INT", scenario: SCENARIO, history: HISTORY, hintsUsed: 0 }).systemInstruction).toContain("Never give a correction that only changes capitalization or punctuation.");
  });
});
