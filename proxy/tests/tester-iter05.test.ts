// tester iter-05: 실제 재시도 코드(가짜 타이머)의 시간 상한, 앱 제한과의 관계, 로그, 종료 응답 불변 조건, 피드백 후처리 순서, 프롬프트 전수 확인
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/router";
import { FakeProvider } from "../src/providers/fake";
import { GeminiProvider } from "../src/providers/gemini";
import { ProviderError } from "../src/providers/llm";
import { buildTurn } from "../src/prompts/build";
import { BUDGETS } from "../src/handlers/retry";
import { ENV, HISTORY, req, SCENARIO, turnBody } from "./fixtures";
import BEG_BIZ from "../../app/content/lessons/BEG-BIZ-01.json";
import BEG_DAY from "../../app/content/lessons/BEG-DAY-01.json";
import BEG_TRV from "../../app/content/lessons/BEG-TRV-01.json";
import INT_BIZ from "../../app/content/lessons/INT-BIZ-01.json";
import INT_DAY from "../../app/content/lessons/INT-DAY-01.json";
import INT_TRV from "../../app/content/lessons/INT-TRV-01.json";
import ADV_BIZ from "../../app/content/lessons/ADV-BIZ-01.json";
import ADV_DAY from "../../app/content/lessons/ADV-DAY-01.json";
import ADV_TRV from "../../app/content/lessons/ADV-TRV-01.json";

const lesson = INT_TRV;

const base = { lessonId: "INT-TRV-01", level: "INT", scenario: SCENARIO, targetExpressions: lesson.targetExpressions, history: HISTORY };
const PATHS = [
  ["turn", "/v1/chat/turn", turnBody()],
  ["hint", "/v1/chat/hint", { ...base, koreanHelp: true }],
  ["feedback", "/v1/feedback", { ...base, hintsUsed: 0 }],
] as const;
const ok = (reply: string, extra = {}) => ({ recast: null, reply, shouldEnd: false, clarification: false, sayThis: null, ...extra });
const gemini = (body: unknown, status = 200) => new Response(JSON.stringify(status === 200 ? { candidates: [{ content: { parts: [{ text: JSON.stringify(body) }] } }] } : body), { status });
const hang = (init?: RequestInit) => new Promise<Response>((_r, reject) => init!.signal!.addEventListener("abort", () => reject(new Error("aborted"))));
afterEach(() => vi.useRealTimers());

describe("TC-P-50 재시도의 전체 시간 (ISS-056, REQ-019, NFR-03) — 실제 GeminiProvider 와 실제 재시도 시계", () => {
  /** 앱 CLIENT_TIMEOUTS. 앱 코드의 값과 같은지는 app/tests/unit/tester-iter05.test.ts 가 본다 */
  const appLimit = { turn: 10000, hint: 10000, feedback: 18000 };
  const run = async (p: string, body: unknown, fetchFn: (n: number, init?: RequestInit) => Promise<Response>) => {
    vi.useFakeTimers();
    let n = 0;
    const logs: any[] = [];
    const t0 = Date.now();
    let end = 0;
    const res = createApp({ provider: () => new GeminiProvider("K", (_u, init) => fetchFn(++n, init)), log: (e) => logs.push(e) }).fetch(req(p, body), ENV).then((r) => ((end = Date.now()), r));
    await vi.advanceTimersByTimeAsync(60_000);
    const r = await res;
    return { status: r.status, body: (await r.json()) as any, ms: end - t0, calls: n, logs };
  };
  it.each(PATHS)("%s: Gemini 가 끝까지 답하지 않으면 두 번 부르고, 앱이 끊기 1초 이상 전에 504", async (kind, p, body) => {
    const r = await run(p, body, (_n, init) => hang(init));
    expect([r.status, r.body.error.code, r.body.error.retryable, r.calls]).toEqual([504, "UPSTREAM_TIMEOUT", true, 2]);
    expect(r.ms).toBe(BUDGETS[kind].totalMs);
    expect(r.ms).toBeLessThanOrEqual(appLimit[kind] - 1000);
  });
  it("503 → 정상: 사용자는 오류를 보지 않는다. 로그에는 대화 내용이 없고 횟수만", async () => {
    const r = await run("/v1/chat/turn", turnBody({ userText: "SECRET-SENTENCE" }), async (n) => (n === 1 ? gemini({ error: { code: 503 } }, 503) : gemini(ok("SECRET-REPLY okay."))));
    expect([r.status, r.body.reply, r.calls]).toEqual([200, "SECRET-REPLY okay.", 2]);
    expect(r.logs).toEqual([{ path: "/v1/chat/turn", status: 200, ms: expect.any(Number), attempts: 2 }]);
  });
  it("1차 503 → 2차 429: 429와 Retry-After 를 그대로 알린다", async () => {
    const fake = new FakeProvider([new ProviderError("UPSTREAM_ERROR", "status 503", undefined, 503), new ProviderError("RATE_LIMITED", undefined, 20, 429)]);
    const res = await createApp({ provider: () => fake, log: () => {}, retry: { now: () => 0, sleep: async () => {} } }).fetch(req("/v1/chat/turn", turnBody()), ENV);
    expect([res.status, res.headers.get("Retry-After"), fake.calls.length]).toEqual([429, "20", 2]);
  });
  it.each([[429], [400], [403], [404]])("상류 %s 은 다시 부르지 않는다", async (status) => {
    const r = await run("/v1/chat/turn", turnBody(), async () => gemini({ error: { code: status } }, status));
    expect([r.status === 200, r.calls]).toEqual([false, 1]);
  });
});

const turn = async (n: number, text: string, shouldEnd: boolean) => {
  const res = await createApp({ provider: () => new FakeProvider([ok(text, { shouldEnd, recast: "LEAK" })]), log: () => {} }).fetch(req("/v1/chat/turn", turnBody({ turnIndex: n })), ENV);
  expect([text, res.status]).toEqual([text, 200]);
  return (await res.json()) as { reply: string; shouldEnd: boolean };
};

describe("TC-P-51 끝내는 응답의 인사 (REQ-008 r3, ISS-064·072)", () => {
  it.each([
    "Room service breakfast is available.", "Your new key is at the front desk. Would you like help with your bags?", "Of course! What time works for you?", "I'll take care of that right away.",
  ])("인사가 없는 12턴 응답 %j: 인사로 끝나고 물음표가 없다", async (t) => {
    const r = await turn(12, t, false);
    expect(r.shouldEnd).toBe(true);
    expect(r.reply).toMatch(/bye for now!$/i);
    expect(r.reply).not.toContain("?");
  });
  // PRD REQ-008 r3: "그 응답에는 짧은 인사가 있고 물음표가 없다". 인사가 아닌 "see you"
  it.each(["I see you have a reservation for tonight.", "I see you're in room 512. Breakfast is included.", "I can see you on the list. Your room is ready."])("ISS-072 %j 는 인사가 아니다", async (t) => {
    expect((await turn(12, t, true)).reply).toMatch(/bye/i);
  });
  it("응답에는 정해진 4개 필드만 있다 (recast 를 앱에 보내지 않음)", async () => {
    expect(Object.keys(await turn(3, "You want to change rooms? Sure.", false)).sort()).toEqual(["clarification", "reply", "sayThis", "shouldEnd"]);
  });
});

describe("TC-P-52 피드백 후처리 (REQ-012, ISS-065)", () => {
  const history = [HISTORY[0], ...["i want to change rooms", "its too noisy at night", "I no like it here", "He go to front desk"].map((text) => ({ speaker: "user" as const, text }))];
  const c = (original: string, corrected: string) => ({ original, corrected, natural: corrected, meaningKo: "뜻", explanationKo: "설명" });
  const fb = async (corrections: unknown[], alt: unknown, over = {}) => {
    const out = { criteria: [], goodPoint: { quote: null, explanationKo: "좋아요" }, corrections, noCorrectionAlternative: alt };
    const res = await createApp({ provider: () => new FakeProvider([out]), log: () => {} }).fetch(req("/v1/feedback", { ...base, history, hintsUsed: 0, ...over }), ENV);
    return { status: res.status, body: (await res.json()) as any };
  };
  it("의미 없는 교정을 먼저 빼고 3개를 고른다. 진짜 교정이 밀려나지 않는다", async () => {
    const r = await fb([c("i want to change rooms", "I want to change rooms."), c("its too noisy at night", "It's too noisy at night."), c("I no like it here", "I don't like it here."), c("He go to front desk", "He went to the front desk.")], null);
    expect(r.body.corrections.map((x: any) => x.original)).toEqual(["its too noisy at night", "I no like it here", "He go to front desk"]);
    expect(r.body.noCorrectionAlternative).toBeNull();
  });
  it("의미 없는 교정만 있으면 '교정 없음 + 더 나은 표현 1개'가 된다 (PRD §5.3-6)", async () => {
    const r = await fb([c("i want to change rooms", "I want to change rooms!")], null);
    expect([r.status, r.body.corrections, r.body.noCorrectionAlternative.en]).toEqual([200, [], lesson.targetExpressions[0].en]);
    expect(r.body.noCorrectionAlternative.explanationKo).toMatch(/[가-힣]/);
  });
  it("대안의 형식이 틀려도(문자열, 필드 없음) 실패하지 않는다", async () => {
    for (const alt of ["Would it be possible?", {}, { en: "" }, { en: "한국어", explanationKo: "x" }]) {
      const r = await fb([], alt);
      expect([r.status, r.body.noCorrectionAlternative.en]).toEqual([200, lesson.targetExpressions[0].en]);
    }
  });
});

describe("TC-P-53 프롬프트 (REQ-010, PRD §3.2)", () => {
  const lessons = [BEG_BIZ, BEG_DAY, BEG_TRV, INT_BIZ, INT_DAY, INT_TRV, ADV_BIZ, ADV_DAY, ADV_TRV];
  it("레슨 9개 × 12턴: 교정 확인 절이 늘 있고, 측정 문장과 정답 예시가 들어가지 않는다", () => {
    expect(lessons).toHaveLength(9);
    for (const l of lessons as any[])
      for (let n = 1; n <= 12; n++) {
        const s = buildTurn({ level: l.level, scenario: l.scenario, history: [{ speaker: "ai", text: l.scenario.openingLine }], userText: "hello", turnIndex: n } as any).systemInstruction;
        expect(s).toContain("Recast check");
        for (const bad of ["want change room", "conditioner is not work", "want exchange", "more better"]) expect(s.toLowerCase()).not.toContain(bad);
        // 10·11턴만 마무리 유도, 12턴은 끝내기
        expect([l.id, n, s.includes("# 7. Wrap-up turn"), s.includes("# 7. Final turn")]).toEqual([l.id, n, n === 10 || n === 11, n === 12]);
      }
  });
});
