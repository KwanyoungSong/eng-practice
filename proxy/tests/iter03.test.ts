// iter-03 TASK-069 발화 상한·피드백 계약 / TASK-070 끝내는 응답에는 질문이 없다
import { describe, expect, it } from "vitest";
import { createApp } from "../src/router";
import { FakeProvider } from "../src/providers/fake";
import { FINAL_GOODBYE } from "../src/handlers/turn";
import { buildTurn } from "../src/prompts/build";
import { MAX_BODY_BYTES, MAX_REPLY, MAX_USER_TEXT } from "../src/validate";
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

const call = async (fake: FakeProvider, path: string, body: unknown) => {
  const res = await createApp({ provider: () => fake, log: () => {} }).fetch(req(path, body), ENV);
  return { status: res.status, body: (await res.json()) as any };
};
const reply = (r: string, shouldEnd = false) => ({ reply: r, shouldEnd, clarification: false, sayThis: null });
const fbOut = { criteria: [], goodPoint: { quote: null, explanationKo: "좋아요" }, corrections: [], noCorrectionAlternative: { en: "Thanks a lot.", explanationKo: "x" } };
const lessons: any[] = [BEG_BIZ, BEG_DAY, BEG_TRV, INT_BIZ, INT_DAY, INT_TRV, ADV_BIZ, ADV_DAY, ADV_TRV];
const feedbackBody = (l: any, history: unknown) => {
  const { goalStepsKo: _g, ...scenario } = l.scenario;
  return { lessonId: l.id, level: l.level, scenario, targetExpressions: l.targetExpressions, history, hintsUsed: 0 };
};

describe("TASK-069 계약", () => {
  it("userText 1000자 200, 1001자 400 (LLM 호출 없음)", async () => {
    expect(MAX_USER_TEXT).toBe(1000);
    expect((await call(new FakeProvider([reply("Sure.")]), "/v1/chat/turn", turnBody({ userText: "a".repeat(1000) }))).status).toBe(200);
    const fake = new FakeProvider([reply("Sure.")]);
    const r = await call(fake, "/v1/chat/turn", turnBody({ userText: "a".repeat(1001) }));
    expect(r).toMatchObject({ status: 400, body: { error: { code: "INVALID_REQUEST", retryable: false } } });
    expect(fake.calls).toHaveLength(0);
  });
  it("사용자 발화가 없는 피드백 요청은 400, LLM 호출 0회. 1줄 있으면 200", async () => {
    const fake = new FakeProvider([fbOut]);
    const r = await call(fake, "/v1/feedback", feedbackBody(lessons[0], HISTORY.slice(0, 1)));
    expect(r).toMatchObject({ status: 400, body: { error: { code: "INVALID_REQUEST", retryable: false } } });
    expect(fake.calls).toHaveLength(0);
    expect((await call(fake, "/v1/feedback", feedbackBody(lessons[0], HISTORY))).status).toBe(200);
  });
  it("레슨 9개: 발화·응답이 모두 상한인 12턴 피드백 본문도 32KB 미만", () => {
    expect(lessons).toHaveLength(9);
    for (const l of lessons) {
      const history = [{ speaker: "ai", text: l.scenario.openingLine }];
      for (let i = 0; i < 12; i++) history.push({ speaker: "user", text: "u".repeat(MAX_USER_TEXT) }, { speaker: "ai", text: "a".repeat(MAX_REPLY) });
      const bytes = new TextEncoder().encode(JSON.stringify(feedbackBody(l, history))).length;
      expect([l.id, bytes < MAX_BODY_BYTES]).toEqual([l.id, true]);
    }
  });
});

describe("TASK-070 끝내는 응답", () => {
  it.each([
    [5, "Enjoy your stay! Anything else?", true, "Enjoy your stay!", true],
    [5, "Anything else I can help with?", true, "Anything else I can help with?", false],
    [5, "What's your room number?", false, "What's your room number?", false],
    [12, "Anything else?", false, FINAL_GOODBYE, true],
    // 표 밖: 질문만 여러 개면 원래 응답을 그대로 두고 대화를 잇는다
    [5, "Is that all? Anything else?", true, "Is that all? Anything else?", false],
    [5, "Good night!", true, "Good night!", true],
    [11, "Take care. Anything else?", false, "Take care. Anything else?", false],
  ])("턴 %i: %s (%s) → %s (%s)", async (turnIndex, text, end, outText, outEnd) => {
    const r = await call(new FakeProvider([reply(text, end)]), "/v1/chat/turn", turnBody({ turnIndex }));
    expect(r.body).toMatchObject({ reply: outText, shouldEnd: outEnd });
  });
  it("open·closing 프롬프트에 조기 종료 문장, final에는 없음. 원칙 2·8이 서로를 가리킴", () => {
    const sys = (turnIndex: number) => buildTurn({ level: "INT", scenario: SCENARIO, history: HISTORY.slice(0, 1), userText: "Hi", turnIndex }).systemInstruction;
    const line = 'If you end the conversation in this reply ("shouldEnd": true), say only a short goodbye with no question.';
    for (const n of [1, 9]) expect(sys(n).trimEnd().endsWith(line)).toBe(true);
    for (const n of [10, 11]) expect(sys(n).trimEnd().endsWith('keep "shouldEnd" false.')).toBe(true);
    expect(sys(12)).not.toContain(line);
    expect(sys(1)).toContain("except in the reply that ends the conversation (see 8).");
    expect(sys(1)).toContain('If you still need an answer from the user, keep "shouldEnd" false.');
  });
});
