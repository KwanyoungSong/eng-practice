// tester (iter-01 5단계) 독립 검증 — 앱 레슨 9개 ↔ 프록시 계약(§6), REQ-008/010/011/012/019, NFR-04/05
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/router";
import { FakeProvider } from "../src/providers/fake";
import { ProviderError } from "../src/providers/llm";
import { buildTurn } from "../src/prompts/build";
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
/** 앱 tutorApi.scenarioPayload 와 같은 변환 (goalStepsKo 제거) */
const scenarioOf = (l: any) => { const { goalStepsKo: _g, ...s } = l.scenario; return s; };
const reply = (r: string, extra = {}) => ({ reply: r, shouldEnd: false, clarification: false, sayThis: null, ...extra });
const call = async (fake: FakeProvider, path: string, body: unknown, log?: (e: any) => void) => {
  const res = await createApp({ provider: () => fake, ...(log ? { log } : {}) }).fetch(req(path, body), ENV);
  return { status: res.status, body: (await res.json()) as any, headers: res.headers };
};
/** 앱이 실제로 만드는 대화 이력: 시작 대사 + (user, ai) × n */
const convo = (l: any, n: number) => {
  const h: { speaker: "ai" | "user"; text: string }[] = [{ speaker: "ai", text: l.scenario.openingLine }];
  for (let i = 1; i <= n; i++) h.push({ speaker: "user", text: `I said thing number ${i}.` }, { speaker: "ai", text: `Reply number ${i}, is there anything else?` });
  return h;
};
const fbOk = { criteria: [{ id: "C1", met: true, quote: "I said thing number 1." }], goodPoint: { quote: null, explanationKo: "좋아요" }, corrections: [], noCorrectionAlternative: { en: "Thanks a lot.", explanationKo: "x" } };

afterEach(() => vi.restoreAllMocks());

describe("TC-P 레슨 9개 × 프록시 strict 계약", () => {
  it.each(LESSONS.map((l) => [l.id, l]))("TC-P-01 %s: turn/hint/feedback 요청이 400 없이 통과", async (_id, l) => {
    const sc = scenarioOf(l);
    const t = await call(new FakeProvider([reply("Sure.")]), "/v1/chat/turn", { lessonId: l.id, level: l.level, scenario: sc, history: convo(l, 0), userText: "Hello.", turnIndex: 1 });
    expect(t.status).toBe(200);
    const h = await call(new FakeProvider([{ hints: [{ en: "Can I get a latte?", ko: "라테 주세요" }] }]), "/v1/chat/hint", { lessonId: l.id, level: l.level, koreanHelp: true, scenario: sc, targetExpressions: l.targetExpressions, history: convo(l, 1) });
    expect(h.status).toBe(200);
    const f = await call(new FakeProvider([fbOk]), "/v1/feedback", { lessonId: l.id, level: l.level, scenario: sc, history: convo(l, 3), hintsUsed: 0 });
    expect(f.status).toBe(200);
  });
  it("TC-P-02 경계: 12번째 턴(이력 23줄) turn 요청은 통과하고 마무리 지시·shouldEnd=true", async () => {
    const l = INT_TRV as any;
    const fake = new FakeProvider([reply("Is there anything else I can help you with?")]);
    const t = await call(fake, "/v1/chat/turn", { lessonId: l.id, level: l.level, scenario: scenarioOf(l), history: convo(l, 11), userText: "Okay.", turnIndex: 12 });
    expect(t.status).toBe(200);
    expect(t.body.shouldEnd).toBe(true);
  });
  it("TC-P-03 경계: ADV 레슨 + 긴 발화(500자) 12턴 이력도 32KB 이내 (413 아님)", async () => {
    const l = ADV_TRV as any;
    const h = convo(l, 11).map((x) => (x.speaker === "user" ? { ...x, text: "a".repeat(500) } : { ...x, text: "b".repeat(400) }));
    const body = { lessonId: l.id, level: l.level, scenario: scenarioOf(l), history: h, userText: "a".repeat(500), turnIndex: 12 };
    expect(JSON.stringify(body).length).toBeLessThan(32 * 1024);
    const t = await call(new FakeProvider([reply("Alright.")]), "/v1/chat/turn", body);
    expect(t.status).toBe(200);
  });
  it.each(LESSONS.map((l) => [l.id, l]))("TC-P-04 %s: 최대 12턴을 채운 대화(이력 25줄)의 피드백이 400 없이 처리돼야 한다 (REQ-008 최대 12턴 + REQ-012)", async (_id, l) => {
    const f = await call(new FakeProvider([fbOk]), "/v1/feedback", { lessonId: l.id, level: l.level, scenario: scenarioOf(l), history: convo(l, 12), hintsUsed: 0 });
    expect({ status: f.status, code: f.body?.error?.code }).toEqual({ status: 200, code: undefined });
  });
});

describe("TC-P 피드백 후처리 (REQ-012, PRD §5.3·§6 원칙 9)", () => {
  const l = INT_TRV as any;
  const body = (history = convo(l, 3)) => ({ lessonId: l.id, level: l.level, scenario: scenarioOf(l), history, hintsUsed: 1 });
  it("TC-P-05 정상: 교정 4개(1개는 지어낸 인용) → 실제 인용 3개만, result는 조건 개수로 계산 (LLM 값 무시)", async () => {
    const raw = {
      criteria: [{ id: "C1", met: true, quote: "I said thing number 1." }, { id: "C2", met: true, quote: "I never said this" }, { id: "C3", met: true }, { id: "C4", met: false }],
      result: "success",
      goodPoint: { quote: "I never said this", explanationKo: "x" },
      corrections: [
        { original: "I said thing number 1.", corrected: "a", natural: "a", explanationKo: "e" },
        { original: "made up sentence", corrected: "b", natural: "b", explanationKo: "e" },
        { original: "thing number 2", corrected: "c", natural: "c", explanationKo: "e" },
        { original: "I SAID THING NUMBER 3", corrected: "d", natural: "d", explanationKo: "e" },
      ],
    };
    const f = await call(new FakeProvider([raw]), "/v1/feedback", body());
    expect(f.status).toBe(200);
    expect(f.body.corrections.map((c: any) => c.corrected)).toEqual(["a", "c", "d"]);
    expect(f.body.result).toBe("almost"); // C1~C3 = 3개 → 거의 성공
    expect(f.body.criteria.find((c: any) => c.id === "C2").quote).toBeNull();
    expect(f.body.goodPoint.quote).toBeNull();
  });
  it("TC-P-06 경계: 조건 4개 = 성공, 2개 = 다시 도전 (PRD §5 판정)", async () => {
    const mk = (n: number) => ({ criteria: ["C1", "C2", "C3", "C4"].map((id, i) => ({ id, met: i < n })), goodPoint: { explanationKo: "x" }, corrections: [], noCorrectionAlternative: { en: "Alt.", explanationKo: "y" } });
    expect((await call(new FakeProvider([mk(4)]), "/v1/feedback", body())).body.result).toBe("success");
    expect((await call(new FakeProvider([mk(2)]), "/v1/feedback", body())).body.result).toBe("retry");
  });
  it("TC-P-07 교정 0개인데 대안 표현이 없으면 200 과 null (iter-05 §6.3)", async () => {
    const f = await call(new FakeProvider([{ criteria: [], goodPoint: { explanationKo: "x" }, corrections: [] }]), "/v1/feedback", body());
    expect(f.status).toBe(200);
    expect(f.body).toMatchObject({ corrections: [], noCorrectionAlternative: null });
  });
});

describe("TC-P 힌트·턴 규칙 (REQ-010, REQ-011)", () => {
  const l = BEG_DAY as any;
  const hb = (koreanHelp: boolean) => ({ lessonId: l.id, level: "BEG", koreanHelp, scenario: scenarioOf(l), targetExpressions: l.targetExpressions, history: convo(l, 1) });
  it("TC-P-08 정상: 힌트 3개 → 최대 2개, koreanHelp=false면 ko 없음", async () => {
    const hints = { hints: [{ en: "A one.", ko: "가" }, { en: "B two.", ko: "나" }, { en: "C three.", ko: "다" }] };
    const on = await call(new FakeProvider([hints]), "/v1/chat/hint", hb(true));
    expect(on.body.hints).toEqual([{ en: "A one.", ko: "가" }, { en: "B two.", ko: "나" }]);
    const off = await call(new FakeProvider([hints]), "/v1/chat/hint", hb(false));
    expect(off.body.hints.every((h: any) => h.ko === undefined)).toBe(true);
  });
  it("TC-P-09 정상: turn 시스템 프롬프트에 recast·역할 유지·영어만·레벨 수치(BEG 12단어)가 들어간다", () => {
    const p = buildTurn({ lessonId: l.id, level: "BEG", scenario: scenarioOf(l), history: convo(l, 0), userText: "I want latte", turnIndex: 1 } as any);
    const sys = p.systemInstruction;
    expect(sys).toMatch(/recast/i);
    expect(sys).toMatch(/12 words/i);
    expect(sys).toMatch(/English/);
    expect(p.contents.map((c: any) => c.text).join("\n")).toContain(l.scenario.openingLine); // 시작 대사는 이력(contents)으로 전달
  });
  it("TC-P-10 정상: sayThis는 BEG에서만 전달, INT에서는 null", async () => {
    const t = (level: string, lesson: any) => call(new FakeProvider([reply("Sure.", { sayThis: "Can I get a latte?" })]), "/v1/chat/turn", { lessonId: lesson.id, level, scenario: scenarioOf(lesson), history: convo(lesson, 0), userText: "라테 주세요", turnIndex: 1 });
    expect((await t("BEG", BEG_DAY)).body.sayThis).toBe("Can I get a latte?");
    expect((await t("INT", INT_TRV)).body.sayThis).toBeNull();
  });
});

describe("TC-P 오류·보안 (REQ-019, NFR-04, NFR-05d)", () => {
  const l = INT_TRV as any;
  const tb = { lessonId: l.id, level: l.level, scenario: scenarioOf(l), history: convo(l, 0), userText: "My secret sentence 777", turnIndex: 1 };
  it("TC-P-11 오류: 상류 일일 한도 → 429 QUOTA_EXCEEDED retryable=false / 분당 → RATE_LIMITED + Retry-After", async () => {
    const q = await call(new FakeProvider([new ProviderError("QUOTA_EXCEEDED")]), "/v1/chat/turn", tb);
    expect(q.status).toBe(429);
    expect(q.body.error).toMatchObject({ code: "QUOTA_EXCEEDED", retryable: false });
    const r = await call(new FakeProvider([new ProviderError("RATE_LIMITED", undefined, 7)]), "/v1/chat/turn", tb);
    expect(r.status).toBe(429);
    expect(r.headers.get("Retry-After")).toBe("7");
  });
  it("TC-P-12 보안: 성공·실패·검증 오류 어느 경로에서도 로그와 console에 사용자 문장이 나오지 않는다", async () => {
    const logs: string[] = [];
    const spies = (["log", "error", "warn", "info", "debug"] as const).map((k) => vi.spyOn(console, k).mockImplementation((...a: unknown[]) => void logs.push(a.map(String).join(" "))));
    const sink = (e: any) => logs.push(JSON.stringify(e));
    await call(new FakeProvider([reply("ok")]), "/v1/chat/turn", tb, sink);
    await call(new FakeProvider([new ProviderError("UPSTREAM_ERROR")]), "/v1/chat/turn", tb, sink);
    await call(new FakeProvider([() => { throw new Error("boom My secret sentence 777"); }]), "/v1/chat/turn", tb, sink);
    await call(new FakeProvider(), "/v1/chat/turn", { ...tb, extra: "My secret sentence 777" }, sink);
    expect(logs.length).toBeGreaterThan(0);
    expect(logs.join("\n")).not.toContain("secret sentence");
    spies.forEach((s) => s.mockRestore());
  });
  it("TC-P-13 보안: 알 수 없는 예외의 메시지가 응답 본문에 새지 않는다 (500 INTERNAL)", async () => {
    const r = await call(new FakeProvider([() => { throw new Error("boom My secret sentence 777"); }]), "/v1/chat/turn", tb);
    expect(r.status).toBe(500);
    expect(JSON.stringify(r.body)).not.toContain("secret");
  });
});
