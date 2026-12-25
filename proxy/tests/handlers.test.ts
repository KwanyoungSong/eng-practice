// TASK-026 turn / TASK-027 hint / TASK-028 feedback (FakeProvider)
import { describe, expect, it } from "vitest";
import { createApp } from "../src/router";
import { FakeProvider } from "../src/providers/fake";
import { ProviderError } from "../src/providers/llm";
import { postProcessFeedback, resultOf } from "../src/handlers/feedback";
import { BEG_SCENARIO, ENV, HISTORY, req, SCENARIO, turnBody } from "./fixtures";

const call = async (fake: FakeProvider, path: string, body: unknown) => {
  const res = await createApp({ provider: () => fake }).fetch(req(path, body), ENV);
  return { status: res.status, body: (await res.json()) as any, headers: res.headers };
};
const reply = (r: string, extra = {}) => ({ reply: r, shouldEnd: false, clarification: false, sayThis: null, ...extra });

describe("POST /v1/chat/turn", () => {
  it("정상: 응답 필드, 턴 모델, X-Prompt-Version", async () => {
    const fake = new FakeProvider([reply("You'd like to change rooms? Sure, may I ask why?")]);
    const r = await call(fake, "/v1/chat/turn", turnBody());
    expect(r.status).toBe(200);
    expect(r.body).toEqual(reply("You'd like to change rooms? Sure, may I ask why?"));
    expect(fake.calls[0].model).toBe("turn-model");
    expect(fake.calls[0].timeoutMs).toBe(5000);
    expect(r.headers.get("X-Prompt-Version")).toBeTruthy();
  });
  it("turnIndex = maxTurns: 마무리 지시 + shouldEnd true", async () => {
    const fake = new FakeProvider([reply("Is there anything else I can help you with?")]);
    const r = await call(fake, "/v1/chat/turn", turnBody({ turnIndex: 12 }));
    expect(fake.calls[0].system).toContain("# 7. Final turn");
    expect(r.body.shouldEnd).toBe(true);
  });
  it("한글 포함 → 1회 재시도 후 성공", async () => {
    const fake = new FakeProvider([reply("네, 알겠습니다"), reply("Sure, I can help.")]);
    const r = await call(fake, "/v1/chat/turn", turnBody());
    expect(r.body.reply).toBe("Sure, I can help.");
    expect(fake.calls).toHaveLength(2);
    expect(fake.calls[1].system).toContain("English only");
  });
  it("한글 2회 → 502 UPSTREAM_BAD_OUTPUT", async () => {
    const r = await call(new FakeProvider([reply("안녕"), reply("안녕하세요")]), "/v1/chat/turn", turnBody());
    expect(r.status).toBe(502);
    expect(r.body.error).toEqual({ code: "UPSTREAM_BAD_OUTPUT", message: "Reply contained Korean", retryable: true });
  });
  it("sayThis 는 BEG 에서만", async () => {
    const say = reply("Sure. Small or large?", { sayThis: "Can I get a small latte, please?" });
    const beg = await call(new FakeProvider([say]), "/v1/chat/turn", turnBody({ lessonId: "BEG-DAY-01", level: "BEG", scenario: BEG_SCENARIO }));
    expect(beg.body.sayThis).toBe("Can I get a small latte, please?");
    const int = await call(new FakeProvider([say]), "/v1/chat/turn", turnBody());
    expect(int.body.sayThis).toBeNull();
  });
  it.each([
    ["RATE_LIMITED", 429, true],
    ["QUOTA_EXCEEDED", 429, false],
    ["UPSTREAM_ERROR", 502, true],
    ["UPSTREAM_TIMEOUT", 504, true],
  ] as const)("오류 전파 %s → %i", async (code, status, retryable) => {
    const err = new ProviderError(code, undefined, code === "RATE_LIMITED" ? 20 : undefined);
    const r = await call(new FakeProvider([err, err]), "/v1/chat/turn", turnBody());
    expect(r.status).toBe(status);
    expect(r.body.error.code).toBe(code);
    expect(r.body.error.retryable).toBe(retryable);
    if (code === "RATE_LIMITED") expect(r.headers.get("Retry-After")).toBe("20");
  });
  it("형식이 틀린 출력 → 502, 알 수 없는 예외 → 500", async () => {
    expect((await call(new FakeProvider([{ foo: 1 }]), "/v1/chat/turn", turnBody())).status).toBe(502);
    expect((await call(new FakeProvider([() => { throw new Error("x"); }]), "/v1/chat/turn", turnBody())).body.error.code).toBe("INTERNAL");
  });
});

describe("POST /v1/chat/hint", () => {
  const body = (koreanHelp: boolean) => ({ lessonId: "INT-TRV-01", level: "INT", koreanHelp, scenario: SCENARIO, targetExpressions: [{ en: "Would it be possible to switch rooms?" }], history: HISTORY });
  const three = { hints: [{ en: "Would it be possible to switch rooms?", ko: "방을 바꿀 수 있을까요?" }, { en: "It's pretty noisy at night.", ko: "밤에 시끄러워요." }, { en: "Third", ko: "셋" }] };
  it("1~2개로 자르기, koreanHelp=true 면 ko 유지", async () => {
    const r = await call(new FakeProvider([three]), "/v1/chat/hint", body(true));
    expect(r.body.hints).toHaveLength(2);
    expect(r.body.hints[0]).toEqual({ en: "Would it be possible to switch rooms?", ko: "방을 바꿀 수 있을까요?" });
  });
  it("koreanHelp=false 면 ko 생략", async () => {
    const r = await call(new FakeProvider([three]), "/v1/chat/hint", body(false));
    expect(r.body.hints.every((h: any) => !("ko" in h))).toBe(true);
  });
  it("힌트 0개 → 502", async () => {
    expect((await call(new FakeProvider([{ hints: [] }]), "/v1/chat/hint", body(true))).status).toBe(502);
  });
});

describe("POST /v1/feedback", () => {
  const history = [
    { speaker: "ai" as const, text: SCENARIO.openingLine },
    { speaker: "user" as const, text: "Hi, I'm in room 512." },
    { speaker: "ai" as const, text: "How can I help?" },
    { speaker: "user" as const, text: "I want change room. Air conditioner is not work." },
    { speaker: "ai" as const, text: "I can offer a room on the ninth floor." },
    { speaker: "user" as const, text: "That's fine. Thank you so much." },
  ];
  const corr = (original: string) => ({ original, corrected: "c", natural: "n", meaningKo: "뜻", explanationKo: "설명" });
  const raw = (over = {}) => ({
    criteria: [
      { id: "C1", met: true, quote: "Hi, I'm in room 512." },
      { id: "C2", met: false, quote: null },
      { id: "C3", met: true, quote: "I want change room." },
      { id: "C4", met: true, quote: "That's fine. Thank you so much." },
    ],
    goodPoint: { quote: "That's fine. Thank you so much.", explanationKo: "좋아요" },
    corrections: [corr("I want change room."), corr("Air conditioner is not work."), corr("I never said this"), corr("Hi, I'm in room 512."), corr("That's fine.")],
    noCorrectionAlternative: null,
    ...over,
  });
  const body = { lessonId: "INT-TRV-01", level: "INT", scenario: SCENARIO, history, hintsUsed: 0 };

  it("교정 5개 → 지어낸 original 제거 → 3개, result 는 프록시 계산(almost)", async () => {
    const fake = new FakeProvider([raw()]);
    const r = await call(fake, "/v1/feedback", body);
    expect(r.status).toBe(200);
    expect(r.body.corrections.map((c: any) => c.original)).toEqual(["I want change room.", "Air conditioner is not work.", "Hi, I'm in room 512."]);
    expect(r.body.result).toBe("almost");
    expect(fake.calls[0].model).toBe("fb-model");
    expect(fake.calls[0].timeoutMs).toBe(9000);
  });
  it("criteria 개수 → result (4 success / 3 almost / 2 retry), LLM 의 result 값은 무시", () => {
    const j = SCENARIO.judgement;
    expect([resultOf(4, j), resultOf(3, j), resultOf(2, j), resultOf(0, j)]).toEqual(["success", "almost", "retry", "retry"]);
    const users = history.filter((h) => h.speaker === "user").map((h) => h.text);
    const all = raw({ criteria: ["C1", "C2", "C3", "C4"].map((id) => ({ id, met: true, quote: null })), result: "retry" } as any);
    expect(postProcessFeedback(all as any, SCENARIO, users).result).toBe("success");
  });
  it("지어낸 인용(criteria quote·goodPoint)은 null", () => {
    const users = history.filter((h) => h.speaker === "user").map((h) => h.text);
    const out = postProcessFeedback(raw({ criteria: [{ id: "C1", met: true, quote: "I am in room 999" }], goodPoint: { quote: "made up", explanationKo: "x" } }) as any, SCENARIO, users);
    expect(out.criteria[0]).toEqual({ id: "C1", met: true, quote: null });
    expect(out.criteria.map((c) => c.id)).toEqual(["C1", "C2", "C3", "C4"]); // 누락 조건은 미달성
    expect(out.goodPoint.quote).toBeNull();
  });
  it("교정 0개 + 대안 → 200, 대안 누락 → 200 과 null (iter-05 §6.3)", async () => {
    const alt = { en: "Would it be possible to switch rooms?", explanationKo: "요청형" };
    const ok = await call(new FakeProvider([raw({ corrections: [], noCorrectionAlternative: alt })]), "/v1/feedback", body);
    expect(ok.status).toBe(200);
    expect(ok.body.noCorrectionAlternative).toEqual(alt);
    const bad = await call(new FakeProvider([raw({ corrections: [corr("never said")], noCorrectionAlternative: null })]), "/v1/feedback", body);
    expect(bad.status).toBe(200);
    expect(bad.body).toMatchObject({ corrections: [], noCorrectionAlternative: null });
  });
});
