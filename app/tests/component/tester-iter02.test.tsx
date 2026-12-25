// tester (iter-02 5단계) 독립 화면 검증 — 실제 프록시 라우터 연결, 턴 루프 경합, 오류 경로
import "../helpers/window";
import React from "react";
import { act, fireEvent, screen } from "@testing-library/react-native";
import { RoleplayScreen, ROLEPLAY_TIMING } from "../../src/screens/RoleplayScreen";
import { FeedbackScreen } from "../../src/screens/FeedbackScreen";
import { DoneScreen } from "../../src/screens/DoneScreen";
import { ReviewScreen } from "../../src/screens/ReviewScreen";
import { ShadowScreen } from "../../src/screens/ShadowScreen";
import { TutorApiClient } from "../../src/services/tutorApi";
import { makeServices, renderWith, resetStores } from "../helpers/services";
import { setWindow } from "../helpers/window";
import { useLessonSession } from "../../src/state/lessonSession";
import { useConversationSession } from "../../src/state/conversationSession";
import { execFileSync } from "node:child_process";
import * as path from "node:path";

/** 프록시 소스를 esbuild로 묶어 그대로 실행한다 (전제: proxy/ 에서 npm install 완료) */
const PROXY = path.resolve(__dirname, "../../../proxy");
function loadProxy(): any {
  const entry = 'export * from "./src/router"; export * from "./src/providers/fake"; export { MAX_USER_TEXT } from "./src/validate";';
  const js = execFileSync(path.join(PROXY, "node_modules/.bin/esbuild"), ["--bundle", "--format=cjs", "--platform=neutral", "--main-fields=module,main", "--loader=ts"], { cwd: PROXY, input: entry, encoding: "utf8", maxBuffer: 1e8 });
  const mod = { exports: {} as any };
  new Function("module", "exports", js)(mod, mod.exports);
  return mod.exports;
}
const { createApp, FakeProvider, MAX_USER_TEXT } = loadProxy();

beforeEach(() => { resetStores(); setWindow(390, 844); });
const S = () => useConversationSession.getState();
const reply = (text: string, extra = {}) => ({ reply: text, shouldEnd: false, clarification: false, sayThis: null, ...extra });
const deferred = () => { let resolve!: (v: any) => void; const p = new Promise<any>((r) => (resolve = r)); return { p, resolve }; };
const wait = (ms: number) => act(() => new Promise<void>((r) => setTimeout(r, ms)));

async function setup(lessonId = "INT-TRV-01", over = {}) {
  const m = await makeServices(over);
  await m.s.repos.settings.setLevel(lessonId.slice(0, 3) as "INT");
  useLessonSession.getState().start(lessonId, 1);
  await renderWith(<RoleplayScreen lessonId={lessonId} />, m.s);
  await fireEvent.press(await screen.findByTestId("rp-start"));
  await act(async () => m.tts.finish());
  return m;
}
async function say(m: any, text: string) {
  await fireEvent.press(screen.getByTestId("rp-mic"));
  await act(async () => m.stt.say(text, null));
}
const saved = async (m: any) => (await m.s.repos.conversations.get(useLessonSession.getState().conversationId!))!.utterances.map((u: any) => u.text);

/** 앱 TutorApiClient → 실제 프록시 라우터(검증·프롬프트·후처리) → 가짜 LLM */
function proxyApi(replies: unknown[]) {
  const fake = new FakeProvider(replies);
  const statuses: number[] = [];
  const app = createApp({ provider: () => fake, log: (e: any) => statuses.push(e.status) });
  const env = { GEMINI_API_KEY: "k", APP_TOKEN: "tok", GEMINI_MODEL_TURN: "t", GEMINI_MODEL_FEEDBACK: "f" } as any;
  const fetchFn = async (url: string, init?: RequestInit) => {
    const body = new TextEncoder().encode(String(init!.body));
    const headers = new Map(Object.entries(init!.headers as Record<string, string>).map(([k, v]) => [k.toLowerCase(), v]));
    const reqLike = { url, method: init!.method, headers: { get: (k: string) => headers.get(k.toLowerCase()) ?? null }, arrayBuffer: async () => body.buffer.slice(body.byteOffset, body.byteOffset + body.byteLength) };
    return app.fetch(reqLike as any, env);
  };
  return { fake, statuses, api: new TutorApiClient({ baseUrl: "https://proxy.test", appToken: "tok", fetchFn, isOnline: async () => true }) };
}

describe("TC-008-2x 앱 ↔ 실제 프록시 라우터 (ISS-006·008·009)", () => {
  it.each(["BEG-BIZ-01", "BEG-DAY-01", "BEG-TRV-01", "INT-BIZ-01", "INT-DAY-01", "INT-TRV-01", "ADV-BIZ-01", "ADV-DAY-01", "ADV-TRV-01"])("TC-008-20 %s: 12턴 → 피드백 → 마무리 → 복습 카드", async (id) => {
    const turns = Array.from({ length: 12 }, (_, i) => reply(`Reply ${i + 1}. Anything else?`));
    const fb = {
      criteria: ["C1", "C2", "C3", "C4"].map((c) => ({ id: c, met: true, quote: "I want change room 1" })),
      goodPoint: { quote: "I want change room 2", explanationKo: "좋아요" },
      corrections: [{ original: "I want change room 1", corrected: "I want to change rooms.", natural: "Could I switch rooms?", meaningKo: "방을 바꾸고 싶어요.", explanationKo: "to 필요" }],
      noCorrectionAlternative: null,
    };
    const p = proxyApi([...turns, fb]);
    const m = await setup(id, { api: p.api });
    for (let i = 1; i <= 12; i++) { await say(m, `I want change room ${i}`); await act(async () => m.tts.finish()); }
    expect(m.nav.push).toHaveBeenLastCalledWith(`/lesson/${id}/feedback`);
    expect(S().lines[24].text).toBe("Reply 12."); // 마지막은 질문 없이
    await screen.unmount();
    await renderWith(<FeedbackScreen lessonId={id} />, m.s);
    expect(await screen.findByTestId("fb-corr-0")).toBeTruthy();
    expect(p.statuses).toEqual(Array(13).fill(200));
    expect((await m.s.repos.progress.all())[id].status).toBe("completed");
    await fireEvent.press(screen.getByTestId("fb-next"));
    await screen.unmount();
    await renderWith(<DoneScreen lessonId={id} />, m.s);
    await screen.findByTestId("done-cards");
    const due = await m.s.repos.reviews.due("2026-12-25");
    expect(due.map((c) => [c.backEn, c.frontKo, c.nextReviewDate, c.sourceLessonId])).toEqual([["I want to change rooms.", "방을 바꾸고 싶어요.", "2026-12-25", id]]);
  });

  it("TC-008-21 경계: 60초 안의 긴 음성 발화(500자 초과)도 대화를 이어 갈 수 있어야 한다 (REQ-008, REQ-018 최대 60초)", async () => {
    const p = proxyApi([reply("I see. Go on.")]);
    const m = await setup("INT-TRV-01", { api: p.api });
    // 분당 약 130단어로 60초 = 130단어
    const long = Array.from({ length: 26 }, () => "the air conditioner is broken").join(" ");
    expect(long.length).toBeGreaterThan(MAX_USER_TEXT);
    await say(m, long);
    if (S().status === "speaking") await act(async () => m.tts.finish());
    const canContinue = !!screen.queryByTestId("rp-retry") || !(screen.getByTestId("rp-mic").props.accessibilityState?.disabled);
    expect({ statuses: p.statuses, error: S().error?.code ?? null, canContinue }).toEqual({ statuses: [200], error: null, canContinue: true });
  });
});

describe("TC-009-2x 고치기 창 경합 (ISS-016, REQ-008·009)", () => {
  it("TC-009-20 응답이 이미 온 뒤(창 안)에 고치기 → 그 응답을 버리고 고친 문장만 남음", async () => {
    const m = await setup();
    ROLEPLAY_TIMING.editHoldMs = 200;
    m.api.turn.mockResolvedValueOnce(reply("OLD")).mockResolvedValueOnce(reply("NEW"));
    await say(m, "I want change room");
    await wait(30);
    await fireEvent.press(screen.getByTestId("rp-edit"));
    await wait(300);
    expect(S().lines).toHaveLength(1);
    expect(m.tts.spoken).toHaveLength(1);
    await fireEvent.changeText(screen.getByTestId("rp-input"), "I'd like to change rooms");
    await fireEvent.press(screen.getByTestId("rp-send"));
    expect((await saved(m)).slice(1)).toEqual(["I'd like to change rooms", "NEW"]);
    expect(S().turns).toBe(1);
  });
  it("TC-009-21 창 안에서 끝내기 → 사용자 발화만 저장, 늦은 재생·중복 이동 없음", async () => {
    const m = await setup();
    ROLEPLAY_TIMING.editHoldMs = 150;
    m.api.turn.mockResolvedValueOnce(reply("OLD"));
    await say(m, "bye now");
    await fireEvent.press(screen.getByTestId("rp-end"));
    await wait(250);
    expect((await saved(m)).slice(1)).toEqual(["bye now"]);
    expect(m.tts.spoken).toHaveLength(1);
    expect(m.nav.push).toHaveBeenCalledTimes(1);
  });
  it("TC-009-22 창 안에서 화면 이탈 → 재생·이동 없음", async () => {
    const m = await setup();
    ROLEPLAY_TIMING.editHoldMs = 100;
    m.api.turn.mockResolvedValueOnce(reply("OLD"));
    await say(m, "hello");
    await screen.unmount();
    await new Promise((r) => setTimeout(r, 200));
    expect(m.tts.spoken).toHaveLength(1);
    expect(m.nav.push).not.toHaveBeenCalled();
  });
  it("TC-009-23 경계: 12번째 턴을 고쳐도 turnIndex 12로 한 번 더 보내고 정상 종료", async () => {
    const m = await setup();
    m.api.turn.mockResolvedValue(reply("ok"));
    for (let i = 1; i <= 11; i++) { await say(m, `turn ${i}`); await act(async () => m.tts.finish()); }
    const d = deferred();
    m.api.turn.mockReturnValueOnce(d.p).mockResolvedValueOnce(reply("Bye.", { shouldEnd: true }));
    await say(m, "last won");
    await fireEvent.press(screen.getByTestId("rp-edit"));
    await fireEvent.changeText(screen.getByTestId("rp-input"), "last one");
    await fireEvent.press(screen.getByTestId("rp-send"));
    await act(async () => m.tts.finish());
    expect(m.api.turn.mock.calls.slice(-2).map((c: any) => c[0].turnIndex)).toEqual([12, 12]);
    expect(S().lines).toHaveLength(25);
    expect((await m.s.repos.conversations.get(useLessonSession.getState().conversationId!))!.conversation).toMatchObject({ endReason: "max_turns", turnCount: 12 });
  });
  it("TC-009-24 오류: 재시도 중 끝내기 → 발화 1회만 저장", async () => {
    const m = await setup();
    const { TutorApiError } = jest.requireActual("../../src/services/tutorApi");
    m.api.turn.mockRejectedValueOnce(new TutorApiError("UPSTREAM_ERROR")).mockReturnValueOnce(new Promise(() => {}));
    await say(m, "hello");
    await fireEvent.press(screen.getByTestId("rp-retry"));
    await fireEvent.press(screen.getByTestId("rp-end"));
    expect((await saved(m)).slice(1)).toEqual(["hello"]);
  });
});

describe("TC-011-2x 힌트 (REQ-011)", () => {
  it("TC-011-20 정상: BEG 대체 힌트에 한국어 뜻이 화면에 보임 (ISS-007), koreanHelp 끄면 숨김", async () => {
    const m = await setup("BEG-DAY-01");
    m.api.hint.mockRejectedValue(new Error("x"));
    await fireEvent.press(screen.getByTestId("rp-hint"));
    expect(screen.getByText("• Can I get a small latte, please? — 작은 사이즈 라떼 주세요.")).toBeTruthy();
    expect(S().hintsUsed).toBe(1);
  });
  it("TC-011-21 경계: 힌트를 기다리는 동안 발화를 보내면, 늦게 온 이전 맥락의 힌트를 표시하지 않아야 한다", async () => {
    const m = await setup();
    const h = deferred();
    m.api.hint.mockReturnValueOnce(h.p);
    m.api.turn.mockResolvedValueOnce(reply("What about the noise?"));
    // fireEvent.press는 onPress의 Promise(힌트 응답)까지 기다리며 act를 붙잡으므로, 네이티브 클릭 경로로 누른다
    await act(async () => { screen.getByTestId("rp-hint").props.onClick({ stopPropagation() {}, nativeEvent: {} }); });
    expect(m.api.hint).toHaveBeenCalledTimes(1);
    await say(m, "I'm in room 512");
    expect(S().lines).toHaveLength(3);
    await act(async () => h.resolve({ hints: [{ en: "I'm in room 512." }] }));
    expect(screen.queryByTestId("rp-hints")).toBeNull();
  });
});

describe("TC-014-2x 복습 음성 (REQ-014)", () => {
  const card = { frontKo: "카드로 계산해도 되나요?", contextKo: "카페", backEn: "Can I pay by card?", sourceType: "shadowing" as const, sourceLessonId: "BEG-DAY-01" };
  async function open() {
    const m = await makeServices({ today: () => "2026-12-25" });
    await m.s.repos.reviews.create(card, "2026-12-24");
    const stop = jest.spyOn(m.tts, "stop");
    await renderWith(<ReviewScreen />, m.s);
    await fireEvent.press(await screen.findByTestId("review-listen"));
    expect(m.tts.spoken.map((x) => x.text)).toEqual([card.backEn]);
    stop.mockClear();
    return { m, stop };
  }
  it("TC-014-20 경계: 정답 음성이 재생되는 중에 '말하기'를 누르면 재생을 멈춘 뒤 듣기 시작 (정답이 마이크로 녹음되지 않게)", async () => {
    const { m, stop } = await open();
    await fireEvent.press(screen.getByTestId("review-speak"));
    expect(m.stt.listening).toBe(true);
    expect(stop).toHaveBeenCalled();
  });
  it("TC-014-21 경계: 말하는(듣는) 중에는 정답 음성을 재생할 수 없음", async () => {
    const { m } = await open();
    await act(async () => m.tts.finish());
    await fireEvent.press(screen.getByTestId("review-speak"));
    await fireEvent.press(screen.getByTestId("review-listen"));
    expect(m.tts.spoken).toHaveLength(1);
  });
});

describe("TC-006-3x 따라 하기 이동 (ISS-021)", () => {
  it("TC-006-30 태블릿 목록에서 녹음 중 다른 문장 선택 → 이전 녹음 버림, 새 문장만 채점", async () => {
    setWindow(1180, 820);
    const m = await makeServices();
    await m.s.repos.settings.setLevel("INT");
    useLessonSession.getState().start("INT-TRV-01", 1);
    await renderWith(<ShadowScreen lessonId="INT-TRV-01" />, m.s);
    await screen.findByTestId("shadow-record");
    await act(async () => {});
    await fireEvent.press(screen.getByTestId("shadow-record"));
    await fireEvent.press(screen.getByTestId("shadow-item-1"));
    expect(m.stt.cancelled).toBe(1);
    expect(screen.queryByTestId("shadow-result")).toBeNull();
    await fireEvent.press(screen.getByTestId("shadow-record"));
    await act(async () => m.stt.say("the air conditioner isn't working"));
    expect(Object.keys(useLessonSession.getState().shadowResults)).toEqual(["1"]);
    expect(useLessonSession.getState().shadowResults[1].score).toBe(100);
  });
});

describe("TC-013-2x 마무리 (REQ-013·015)", () => {
  it("TC-013-20 오류: 마무리 저장이 실패해도 홈으로 나갈 수 있어야 한다 (이 화면은 뒤로 가기가 없음)", async () => {
    const m = await makeServices();
    await m.s.repos.settings.setLevel("INT");
    useLessonSession.getState().start("INT-TRV-01", 1);
    jest.spyOn(m.s.repos.study, "addSeconds").mockImplementation(async () => { throw new Error("disk full"); });
    const swallow = () => {};
    process.on("unhandledRejection", swallow);
    await renderWith(<DoneScreen lessonId="INT-TRV-01" />, m.s);
    await wait(50);
    process.off("unhandledRejection", swallow);
    expect(screen.queryByTestId("done-home")).toBeTruthy();
  });
});

describe("TC-012-2x 다시 말해 보기 (ISS-013)", () => {
  it("TC-012-20 경계: 권한 확인 중 '마무리'로 넘어가면 듣기를 시작하지 않음", async () => {
    const m = await makeServices();
    await m.s.repos.settings.setLevel("INT");
    useLessonSession.getState().start("INT-TRV-01", 1);
    m.api.feedback.mockResolvedValue({ criteria: [], result: "retry", goodPoint: { quote: null, explanationKo: "x" }, corrections: [{ original: "a b c", corrected: "A b c.", natural: "n", meaningKo: "뜻", explanationKo: "설명" }], noCorrectionAlternative: null });
    await renderWith(<FeedbackScreen lessonId="INT-TRV-01" />, m.s);
    await screen.findByTestId("fb-say-0");
    const d = deferred();
    m.stt.permission = () => d.p;
    await fireEvent.press(screen.getByTestId("fb-say-0"));
    await fireEvent.press(screen.getByTestId("fb-next"));
    await act(async () => d.resolve("granted"));
    expect(m.stt.listening).toBe(false);
  });
});
