// iter-02 TASK-048 계약 상한 / TASK-049 턴 단계 / TASK-050 피드백 후처리
import { describe, expect, it } from "vitest";
import { createApp } from "../src/router";
import { FakeProvider } from "../src/providers/fake";
import { isQuoteOf } from "../src/handlers/common";
import { removeQuestions } from "../src/handlers/turn";
import { buildFeedback, buildTurn, PROMPT_VERSION } from "../src/prompts/build";
import { turnPhase } from "../src/prompts/phase";
import { MAX_HISTORY, MAX_REPLY } from "../src/validate";
import { ENV, HISTORY, req, SCENARIO, turnBody } from "./fixtures";
import lesson from "../../app/content/lessons/INT-TRV-01.json";

const call = async (fake: FakeProvider, path: string, body: unknown) => {
  const res = await createApp({ provider: () => fake, log: () => {} }).fetch(req(path, body), ENV);
  return { status: res.status, body: (await res.json()) as any };
};
const reply = (r: string, extra = {}) => ({ reply: r, shouldEnd: false, clarification: false, sayThis: null, ...extra });
const lines = (n: number) => Array.from({ length: n }, (_, i) => ({ speaker: i % 2 ? "user" : "ai", text: `line number ${i}` }));
const base = { lessonId: "INT-TRV-01", level: "INT", scenario: SCENARIO };
const fbOut = (over = {}) => ({ criteria: [], goodPoint: { quote: null, explanationKo: "좋아요" }, corrections: [], noCorrectionAlternative: { en: "Thanks a lot.", explanationKo: "x" }, ...over });

describe("TASK-048 계약 상한", () => {
  it("이력 25줄 통과, 26줄 400 (turn·hint·feedback)", async () => {
    expect(MAX_HISTORY).toBe(25);
    const cases: [string, unknown, (h: unknown) => unknown][] = [
      ["/v1/chat/turn", reply("Sure."), (history) => turnBody({ history })],
      ["/v1/chat/hint", { hints: [{ en: "Hello." }] }, (history) => ({ ...base, koreanHelp: true, targetExpressions: [], history })],
      ["/v1/feedback", fbOut(), (history) => ({ ...base, history, hintsUsed: 0 })],
    ];
    for (const [path, out, body] of cases) {
      expect([path, (await call(new FakeProvider([out]), path, body(lines(25)))).status]).toEqual([path, 200]);
      expect([path, (await call(new FakeProvider([out]), path, body(lines(26)))).status]).toEqual([path, 400]);
    }
  });
  it("응답 1000자는 통과, 1001자는 502", async () => {
    expect((await call(new FakeProvider([reply("a".repeat(MAX_REPLY))]), "/v1/chat/turn", turnBody())).status).toBe(200);
    const long = await call(new FakeProvider([reply("a".repeat(MAX_REPLY + 1))]), "/v1/chat/turn", turnBody());
    expect(long.status).toBe(502);
    expect(long.body.error).toMatchObject({ code: "UPSTREAM_BAD_OUTPUT", retryable: true });
  });
  it("feedback targetExpressions: 있음·없음 200, 안쪽 알 수 없는 필드·11개는 400", async () => {
    const send = async (over: object) => (await call(new FakeProvider([fbOut()]), "/v1/feedback", { ...base, history: HISTORY, hintsUsed: 0, ...over })).status;
    expect(await send({})).toBe(200);
    expect(await send({ targetExpressions: lesson.targetExpressions })).toBe(200);
    expect(await send({ targetExpressions: [{ en: "a", foo: 1 }] })).toBe(400);
    expect(await send({ targetExpressions: Array.from({ length: 11 }, () => ({ en: "a" })) })).toBe(400);
  });
});

describe("TASK-049 턴 단계", () => {
  const sys = (turnIndex: number, scenario = SCENARIO) => buildTurn({ level: "INT", scenario, history: HISTORY.slice(0, 1), userText: "Hi", turnIndex }).systemInstruction;
  it("maxTurns 12: 1·9 open / 10·11 closing / 12 final", () => {
    expect([1, 9, 10, 11, 12].map((n) => turnPhase(n, 12))).toEqual(["open", "open", "closing", "closing", "final"]);
  });
  it("10·11턴에만 closingPrompt, 턴 번호는 항상", () => {
    for (const n of [10, 11]) {
      expect(sys(n)).toContain(`"${SCENARIO.closingPrompt}"`);
      expect(sys(n)).toContain(`turn ${n} of 12`);
    }
    expect(sys(9)).toContain("turn 9 of 12");
    expect(sys(9)).not.toContain(SCENARIO.closingPrompt);
    expect(sys(12)).toContain("turn 12 of 12");
    expect(sys(12)).not.toContain(SCENARIO.closingPrompt);
  });
  it("removeQuestions", () => {
    expect(removeQuestions("Take care. Anything else?")).toBe("Take care.");
    expect(removeQuestions("Take care. Is that all? Anything else?")).toBe("Take care.");
    expect(removeQuestions("Anything else?")).toBe("");
    expect(removeQuestions("Really? Take care!")).toBe("Take care!");
    expect(removeQuestions("Goodbye! Is that okay, Mr. Kim?")).toBe("Goodbye!");
  });
  it("마지막 턴에만 후처리 적용", async () => {
    const out = reply("Take care. Anything else?");
    const last = await call(new FakeProvider([out]), "/v1/chat/turn", turnBody({ turnIndex: 12 }));
    expect(last.body).toMatchObject({ reply: "Take care.", shouldEnd: true });
    const mid = await call(new FakeProvider([out]), "/v1/chat/turn", turnBody({ turnIndex: 11 }));
    expect(mid.body).toMatchObject({ reply: "Take care. Anything else?", shouldEnd: false });
  });
  it("프롬프트 버전", () => expect(PROMPT_VERSION).toBe("2026-12-25.4"));
});

describe("TASK-050 피드백", () => {
  const build = (targetExpressions?: { en: string; ko?: string }[]) =>
    buildFeedback({ level: "INT", scenario: SCENARIO, history: HISTORY, hintsUsed: 0, targetExpressions }).systemInstruction;
  it("목표 표현 5개가 프롬프트에 들어감, 빈 배열·없음이면 절 없음", () => {
    for (const t of lesson.targetExpressions) expect(build(lesson.targetExpressions)).toContain(`- ${t.en}`);
    expect(build([])).not.toContain("Target expressions of this lesson");
    expect(build()).not.toContain("Target expressions of this lesson");
    expect(build()).toContain("at least 3 words, or the whole utterance");
  });
  it("인용 검사: 단어 단위·최소 길이", () => {
    expect(isQuoteOf("Hot, please.", ["Hot, please."])).toBe(true);
    expect(isQuoteOf("I want change room.", ["Hi there. I want change room tonight please okay"])).toBe(true);
    expect(isQuoteOf("I", ["I want to change my room tonight please"])).toBe(false);
    expect(isQuoteOf("room", ["I want to change my room tonight please"])).toBe(false);
    expect(isQuoteOf("art", ["Let's start now"])).toBe(false);
    expect(isQuoteOf("art", ["start"])).toBe(false);
    expect(isQuoteOf(" ", ["start"])).toBe(false);
  });
  it("영어 필드에 한글·빈 값이 있는 교정 제거, 남은 교정은 유지", async () => {
    const c = (corrected: string, natural: string) => ({ original: "I want change room.", corrected, natural, meaningKo: "뜻", explanationKo: "설명" });
    const raw = fbOut({ corrections: [c("방을 바꿔 주세요", "ok"), c("I want to change rooms.", "방"), c("I want to change rooms.", " "), c("Good one.", "Better one.")] });
    const r = await call(new FakeProvider([raw]), "/v1/feedback", { ...base, history: HISTORY, hintsUsed: 0 });
    expect(r.body.corrections.map((x: any) => x.corrected)).toEqual(["Good one."]);
  });
  it("대안 en에 한글 → 200 과 null (iter-05 §6.3)", async () => {
    const r = await call(new FakeProvider([fbOut({ noCorrectionAlternative: { en: "방 바꾸기", explanationKo: "x" } })]), "/v1/feedback", { ...base, history: HISTORY, hintsUsed: 0 });
    expect(r.status).toBe(200);
    expect(r.body.noCorrectionAlternative).toBeNull();
  });
});
