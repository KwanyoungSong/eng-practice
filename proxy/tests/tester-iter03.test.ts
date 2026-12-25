// tester iter-03: 끝내는 응답의 질문 제거 경계(REQ-008·010, ADR-022), 피드백 계약 경계(ADR-019), 본문 상한(ADR-017)
import { describe, expect, it } from "vitest";
import { createApp } from "../src/router";
import { FakeProvider } from "../src/providers/fake";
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

const call = async (fake: FakeProvider, p: string, body: unknown, logs: unknown[] = []) => {
  const res = await createApp({ provider: () => fake, log: (e) => void logs.push(e) }).fetch(req(p, body), ENV);
  return { status: res.status, body: (await res.json()) as any };
};
const turn = async (turnIndex: number, text: string, shouldEnd: boolean) =>
  (await call(new FakeProvider([{ reply: text, shouldEnd, clarification: false, sayThis: null }]), "/v1/chat/turn", turnBody({ turnIndex }))).body;

describe("TC-P-30 끝내는 응답에 질문이 남지 않음", () => {
  it.each([
    ['Good night! "Anything else?"', "Good night!"],
    ["Good night! (Anything else?)", "Good night!"],
    ["Good night! Really?! Anything else??", "Good night!"],
    ["Good night!\nAnything else?", "Good night!"],
  ])("%j", async (text, want) => {
    for (const n of [5, 12]) expect(await turn(n, text, true)).toMatchObject({ reply: want, shouldEnd: true });
  });
  it("인사가 없던 응답: 12턴은 인사를 붙여 끝내고, 턴이 남았으면 원문 그대로 잇는다 (iter-05 ADR-038)", async () => {
    const text = "Thank you, Mr. Kim. Will that be all?";
    expect(await turn(12, text, true)).toMatchObject({ reply: "Thank you, Mr. Kim. Take care! Bye for now!", shouldEnd: true });
    expect(await turn(5, text, true)).toMatchObject({ reply: text, shouldEnd: false });
  });
  it.each([
    "Boarding starts at 1:50 p.m. Is there anything else I can help you with?",
    "Breakfast opens at 6 a.m. Anything else?",
  ])("시각(a.m./p.m.)으로 끝난 문장 뒤의 질문: %j", async (text) => {
    const r = await turn(12, text, true);
    expect(r).toMatchObject({ reply: `${text.slice(0, text.indexOf(".m.") + 3)} Take care! Bye for now!`, shouldEnd: true });
  });
  it("문장 중간의 p.m.은 자르지 않음", async () => {
    expect(await turn(12, "We close at 9 p.m. on Friday. See you!", true)).toMatchObject({ reply: "We close at 9 p.m. on Friday. See you!", shouldEnd: true });
  });
});

describe("TC-P-31 피드백 요청의 사용자 발화", () => {
  const fbBody = (history: unknown) => ({ lessonId: "INT-TRV-01", level: "INT", scenario: SCENARIO, history, hintsUsed: 0 });
  it.each([["빈 이력", []], ["AI 두 줄", [HISTORY[0], HISTORY[0]]], ["사용자 줄이 빈 문자열", [HISTORY[0], { speaker: "user", text: "" }]]])("%s → 400, LLM 0회, 로그에 내용 없음", async (_n, h) => {
    const fake = new FakeProvider([{}]);
    const logs: unknown[] = [];
    expect(await call(fake, "/v1/feedback", fbBody(h), logs)).toMatchObject({ status: 400, body: { error: { code: "INVALID_REQUEST", retryable: false } } });
    expect(fake.calls).toHaveLength(0);
    expect(JSON.stringify(logs)).not.toContain(SCENARIO.openingLine);
  });
});

describe("TC-P-32 발화 1000자 상한과 본문 32KB", () => {
  const lessons: any[] = [BEG_BIZ, BEG_DAY, BEG_TRV, INT_BIZ, INT_DAY, INT_TRV, ADV_BIZ, ADV_DAY, ADV_TRV];
  it("레슨 9개 12번째 턴·힌트: 이력이 모두 상한이어도 200", async () => {
    expect(lessons).toHaveLength(9);
    for (const l of lessons) {
      const { goalStepsKo: _g, ...scenario } = l.scenario;
      const history = [{ speaker: "ai", text: scenario.openingLine }];
      for (let i = 0; i < 11; i++) history.push({ speaker: "user", text: "u".repeat(MAX_USER_TEXT) }, { speaker: "ai", text: "a".repeat(MAX_REPLY) });
      const base = { lessonId: l.id, level: l.level, scenario, history };
      const t = { ...base, userText: "u".repeat(MAX_USER_TEXT), turnIndex: 12 };
      const h = { ...base, koreanHelp: true, targetExpressions: l.targetExpressions };
      for (const b of [t, h]) expect(new TextEncoder().encode(JSON.stringify(b)).length).toBeLessThan(MAX_BODY_BYTES);
      expect((await call(new FakeProvider([{ reply: "Bye.", shouldEnd: true, clarification: false, sayThis: null }]), "/v1/chat/turn", t)).status).toBe(200);
      expect((await call(new FakeProvider([{ hints: [{ en: "Thanks.", ko: "고마워요" }] }]), "/v1/chat/hint", h)).status).toBe(200);
    }
  });
});
