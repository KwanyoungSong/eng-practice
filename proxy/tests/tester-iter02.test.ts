// tester (iter-02 5단계) 독립 검증 — 12턴 계약·턴 단계·피드백 후처리 (ISS-004/006/008/009/018, REQ-008/010/012, NFR-05)
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/router";
import { FakeProvider } from "../src/providers/fake";
import { isQuoteOf } from "../src/handlers/common";
import { stripTrailingQuestion } from "../src/handlers/turn";
import { turnPhase } from "../src/prompts/phase";
import { SCENE_START } from "../src/prompts/build";
import { ENV, req } from "./fixtures";
import BEG_BIZ from "../../app/content/lessons/BEG-BIZ-01.json";
import BEG_DAY from "../../app/content/lessons/BEG-DAY-01.json";
import BEG_TRV from "../../app/content/lessons/BEG-TRV-01.json";
import INT_BIZ from "../../app/content/lessons/INT-BIZ-01.json";
import INT_DAY from "../../app/content/lessons/INT-DAY-01.json";
import INT_TRV from "../../app/content/lessons/INT-TRV-01.json";
import ADV_BIZ from "../../app/content/lessons/ADV-BIZ-01.json";
import ADV_DAY from "../../app/content/lessons/ADV-DAY-01.json";
import ADV_TRV from "../../app/content/lessons/ADV-TRV-01.json";

const LESSONS: any[] = [BEG_BIZ, BEG_DAY, BEG_TRV, INT_BIZ, INT_DAY, INT_TRV, ADV_BIZ, ADV_DAY, ADV_TRV];
const scenarioOf = (l: any) => { const { goalStepsKo: _g, ...s } = l.scenario; return s; };
const reply = (r: string, extra = {}) => ({ reply: r, shouldEnd: false, clarification: false, sayThis: null, ...extra });
const call = async (fake: FakeProvider, path: string, body: unknown, log: (e: any) => void = () => {}) => {
  const res = await createApp({ provider: () => fake, log }).fetch(req(path, body), ENV);
  return { status: res.status, body: (await res.json()) as any };
};
const fb = (over = {}) => ({ criteria: [], goodPoint: { quote: null, explanationKo: "좋아요" }, corrections: [], noCorrectionAlternative: { en: "Thanks a lot.", explanationKo: "x" }, ...over });
afterEach(() => vi.restoreAllMocks());

it("레슨 9개를 읽었다", () => expect(LESSONS).toHaveLength(9));

describe("TC-P-20 12턴 전 과정", () => {
  it.each(LESSONS.map((l) => [l.id, l]))("%s: 1~12턴 200, 유도 대사는 10·11턴만, 12턴은 질문 없이 종료, 25줄 피드백 200", async (_id, l) => {
    const history: { speaker: "ai" | "user"; text: string }[] = [{ speaker: "ai", text: l.scenario.openingLine }];
    const common = { lessonId: l.id, level: l.level, scenario: scenarioOf(l) };
    const withPrompt: number[] = [];
    for (let n = 1; n <= 12; n++) {
      const fake = new FakeProvider([reply(`Okay, noted number ${n}. Is there anything else?`)]);
      const r = await call(fake, "/v1/chat/turn", { ...common, history, userText: `My answer number ${n}.`, turnIndex: n });
      expect([n, r.status]).toEqual([n, 200]);
      const sent = fake.calls[0] as any;
      if (sent.system.includes(l.scenario.closingPrompt)) withPrompt.push(n);
      expect(sent.system).toContain(`turn ${n} of 12`);
      expect(sent.contents[0]).toEqual({ role: "user", text: SCENE_START });
      expect(r.body.shouldEnd).toBe(n === 12);
      expect(r.body.reply.endsWith("?")).toBe(n !== 12);
      expect(JSON.stringify(r.body)).not.toContain(SCENE_START);
      history.push({ speaker: "user", text: `My answer number ${n}.` }, { speaker: "ai", text: r.body.reply });
    }
    expect(withPrompt).toEqual([10, 11]);
    expect(history).toHaveLength(25);
    const fake = new FakeProvider([fb()]);
    const f = await call(fake, "/v1/feedback", { ...common, targetExpressions: l.targetExpressions, history, hintsUsed: 0 });
    expect(f.status).toBe(200);
    for (const t of l.targetExpressions) expect((fake.calls[0] as any).system).toContain(`- ${t.en}`);
  });
  it.each(LESSONS.map((l) => [l.id, l]))("TC-P-21 %s: aiRules에 마무리 시점 규칙이 남아 있지 않음", (_id, l) => {
    expect(l.scenario.aiRules.filter((r: string) => /마무리를 유도|최대 \d+\s*턴|\d+\s*턴이 되도록/.test(r))).toEqual([]);
  });
});

describe("TC-P-22 계약 경계", () => {
  const l = LESSONS.find((x) => x.id === "INT-TRV-01")!;
  const body = (over = {}, sc = {}) => ({ lessonId: l.id, level: "INT", scenario: { ...scenarioOf(l), ...sc }, history: [{ speaker: "ai", text: "Hi." }], userText: "Hello.", turnIndex: 1, ...over });
  const status = async (b: unknown) => (await call(new FakeProvider([reply("Sure.")]), "/v1/chat/turn", b)).status;
  it("turnIndex 0·13, maxTurns 13, 빈 history → 400", async () => {
    expect(await status(body({ turnIndex: 12 }))).toBe(200);
    for (const b of [body({ turnIndex: 0 }), body({ turnIndex: 13 }), body({}, { maxTurns: 13 }), body({ history: [] })]) expect(await status(b)).toBe(400);
  });
  it("userText 1000자 200 / 1001자 400 (재시도 불가)", async () => {
    expect(await status(body({ userText: "a".repeat(1000) }))).toBe(200);
    const r = await call(new FakeProvider([reply("x")]), "/v1/chat/turn", body({ userText: "a".repeat(1001) }));
    expect(r).toMatchObject({ status: 400, body: { error: { code: "INVALID_REQUEST", retryable: false } } });
  });
  it("짧은 maxTurns에서도 단계가 정의됨 (1·2·3)", () => {
    expect(turnPhase(1, 1)).toBe("final");
    expect([1, 2].map((n) => turnPhase(n, 2))).toEqual(["closing", "final"]);
    expect([1, 2, 3].map((n) => turnPhase(n, 3))).toEqual(["closing", "closing", "final"]);
  });
  it("12턴에 한글 → 재시도 응답에도 질문 제거·종료 적용, 두 번 다 한글이면 502", async () => {
    const ok = await call(new FakeProvider([reply("안녕히 가세요"), reply("Good night. Need anything?")]), "/v1/chat/turn", body({ turnIndex: 12 }));
    expect(ok.body).toMatchObject({ reply: "Good night.", shouldEnd: true });
    const bad = await call(new FakeProvider([reply("안녕"), reply("안녕")]), "/v1/chat/turn", body({ turnIndex: 12 }));
    expect(bad).toMatchObject({ status: 502, body: { error: { retryable: true } } });
  });
});

describe("TC-P-23 질문 제거", () => {
  it.each([
    ["Goodbye, Dr. Lee. Shall we?", "Goodbye, Dr. Lee."],
    ["Take care! Okay?!", "Take care!"],
    ["He said “ready?” Bye now.", "He said “ready?” Bye now."],
    ["Bye. “Anything else?”", "Bye."],
    ["See you at 3 p.m. Is that fine?", "See you at 3 p.m. Is that fine?"], // 약어로 끝나 한 문장으로 본다 (알려진 한계, 지우지 않는 쪽)
    ["No punctuation at all", "No punctuation at all"],
  ])("%s", (input, out) => expect(stripTrailingQuestion(input)).toBe(out));
});

describe("TC-P-24 인용 검사 경계 (ISS-018)", () => {
  it.each([
    ["2단어/4단어 = 50% 통과", "change room", ["please change room now"], true],
    ["2단어/5단어 = 40% 거부", "change room", ["please change room right now"], false],
    ["3단어면 긴 발화에서도 통과", "my air conditioner", ["hello there my air conditioner is not working at all tonight"], true],
    ["두 발화에 걸친 인용 거부", "room please help me", ["change my room please", "help me now"], false],
    ["둥근 아포스트로피·대소문자", "It’s Too NOISY", ["it's too noisy at night in here"], true],
    ["순서가 다르면 거부", "room my change", ["change my room"], false],
    ["한글만 있는 인용 거부", "방 바꿔", ["방 바꿔 주세요"], false],
  ] as [string, string, string[], boolean][])("%s", (_n, q, u, ok) => expect(isQuoteOf(q, u)).toBe(ok));
  it("criteria·goodPoint 인용에도 같은 규칙, 걸러낸 뒤 3개로 자름", async () => {
    const l = LESSONS.find((x) => x.id === "INT-TRV-01")!;
    const said = "I want change room because it is so noisy tonight";
    const c = (original: string, corrected: string) => ({ original, corrected, natural: "Fine.", meaningKo: "뜻", explanationKo: "설명" });
    const raw = fb({
      criteria: [{ id: "C1", met: true, quote: "room" }, { id: "C2", met: true, quote: "it is so noisy" }],
      goodPoint: { quote: "I", explanationKo: "좋아요" },
      corrections: [c("room", "x0"), c(said, "x1"), c("I want change", "x2"), c("it is so", "x3"), c("so noisy tonight", "x4")],
    });
    const r = await call(new FakeProvider([raw]), "/v1/feedback", { lessonId: l.id, level: "INT", scenario: scenarioOf(l), history: [{ speaker: "user", text: said }], hintsUsed: 0 });
    expect(r.status).toBe(200);
    expect(r.body.criteria.slice(0, 2).map((x: any) => x.quote)).toEqual([null, "it is so noisy"]);
    expect(r.body.goodPoint.quote).toBeNull();
    expect(r.body.corrections.map((x: any) => x.corrected)).toEqual(["x1", "x2", "x3"]);
  });
});

it("TC-P-25 새 필드 targetExpressions도 로그에 남지 않음 (NFR-05d)", async () => {
  const l = LESSONS[0];
  const spies = (["log", "warn", "error", "info"] as const).map((k) => vi.spyOn(console, k).mockImplementation(() => {}));
  const logs: any[] = [];
  const send = (t: unknown) => call(new FakeProvider([fb()]), "/v1/feedback", { lessonId: l.id, level: l.level, scenario: scenarioOf(l), targetExpressions: t, history: [{ speaker: "user", text: "SECRET-USER" }], hintsUsed: 0 }, (e) => logs.push(e));
  await send([{ en: "SECRET-TARGET" }]);
  await send([{ en: "SECRET-TARGET", bad: 1 }]);
  expect(logs.map((x) => x.status)).toEqual([200, 400]);
  expect(JSON.stringify([logs, spies.flatMap((s) => s.mock.calls)])).not.toContain("SECRET");
});
