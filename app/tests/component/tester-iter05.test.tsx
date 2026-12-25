// tester iter-05: 대화 간격의 경계와 겹침, 실제 프록시와 이은 재시도, 튜토리얼(오프라인·권한 없음·모든 쪽), 말하기 버튼 상태, 설정의 음성
import "../helpers/window";
import React from "react";
import { act, fireEvent, screen } from "@testing-library/react-native";
import { ROLEPLAY_TIMING } from "../../src/components/useRoleplayLoop";
import { ko } from "../../src/i18n/ko";
import { turnLatency } from "../../src/lib/latency";
import { FeedbackScreen } from "../../src/screens/FeedbackScreen";
import { ReviewScreen } from "../../src/screens/ReviewScreen";
import { RoleplayScreen } from "../../src/screens/RoleplayScreen";
import { SettingsScreen } from "../../src/screens/SettingsScreen";
import { ShadowScreen } from "../../src/screens/ShadowScreen";
import { TutorialScreen } from "../../src/screens/TutorialScreen";
import { TutorApiClient, TutorApiError } from "../../src/services/tutorApi";
import type { TurnGapMs } from "../../src/data/repos/settings";
import { useConversationSession } from "../../src/state/conversationSession";
import { useLessonSession } from "../../src/state/lessonSession";
import { useSettingsStore } from "../../src/state/settingsStore";
import { loadProxy } from "../helpers/proxy";
import { FakeClock, makeServices, renderWith, resetStores } from "../helpers/services";
import { setWindow } from "../helpers/window";

const ID = "INT-TRV-01";
beforeEach(() => { resetStores(); setWindow(390, 844); });
afterEach(() => { ROLEPLAY_TIMING.editHoldMs = 1500; jest.restoreAllMocks(); });
const S = () => useConversationSession.getState();
const has = (id: string) => !!screen.queryByTestId(id);
const press = (id: string) => fireEvent.press(screen.getByTestId(id));
const icon = (id: string) => (screen.getByTestId(id) as any).queryAll((n: any) => n.type === "SymbolView")[0].props.name.ios;
const reply = (text: string, extra = {}) => ({ reply: text, shouldEnd: false, clarification: false, sayThis: null, ...extra });
const deferred = () => { let resolve!: (v: any) => void; let reject!: (e: any) => void; const p = new Promise<any>((a, b) => { resolve = a; reject = b; }); return { p, resolve, reject }; };

async function open(o: { gap?: TurnGapMs; input?: "voice" | "text"; over?: any; hold?: number } = {}) {
  const m = await makeServices(o.over);
  await m.s.repos.settings.setLevel("INT");
  await m.s.repos.settings.set("turnGapMs", o.gap ?? 1000);
  await m.s.repos.settings.set("inputMode", o.input ?? "voice");
  useLessonSession.getState().start(ID, 1);
  await renderWith(<RoleplayScreen lessonId={ID} />, m.s);
  await fireEvent.press(await screen.findByTestId("rp-start"));
  await act(async () => m.tts.finish());
  ROLEPLAY_TIMING.editHoldMs = o.hold ?? 1500;
  return m;
}
type M = Awaited<ReturnType<typeof open>>;
const say = async (m: M, t: string) => { await press("rp-mic"); await act(async () => m.stt.say(t, null)); };
const type = async (t: string) => { await fireEvent.changeText(screen.getByTestId("rp-input"), t); await press("rp-send"); };
const tick = (m: { clock: FakeClock }, ms: number) => act(async () => m.clock.advance(ms));
const said = (m: M) => m.tts.spoken.slice(1).map((x) => x.text);
const saved = async (m: M) => (await m.s.repos.conversations.get(useLessonSession.getState().conversationId!))!.utterances.slice(1).map((u) => u.text);

describe("TC-008-50 대화 간격의 경계 (REQ-008 r4, PRD §3.5)", () => {
  it.each([[0, 1500], [1499, 1500], [1500, 1500], [1501, 1501], [2400, 2400]])("음성: 응답이 %dms 에 오면 준비는 %dms, 1초 뒤에 말한다", async (at, ready) => {
    const m = await open();
    const d = deferred();
    m.api.turn.mockReturnValueOnce(d.p);
    await say(m, "hello");
    await tick(m, at);
    await act(async () => d.resolve(reply("R")));
    await tick(m, ready - at);
    await tick(m, 999);
    expect(said(m)).toEqual([]);
    await tick(m, 1);
    expect(said(m)).toEqual(["R"]);
    expect(turnLatency.samples.at(-1)).toBe(ready); // 간격을 뺀 값 (NFR-03)
  });
  it("고치기는 1499ms 까지 되고, 고치면 먼저 온 응답을 버린다. 간격에 들어가면 할 수 없다", async () => {
    const m = await open();
    m.api.turn.mockResolvedValueOnce(reply("OLD")).mockResolvedValueOnce(reply("NEW"));
    await say(m, "I want change");
    await tick(m, 1499);
    await press("rp-edit");
    await tick(m, 60_000);
    expect(said(m)).toEqual([]);
    await type("I want to change rooms");
    expect(has("rp-edit")).toBe(false);
    await tick(m, 1000);
    expect([said(m), await saved(m)]).toEqual([["NEW"], ["I want to change rooms", "NEW"]]);
  });
  it("고치기 창 안에서 실패하면 창이 끝나기를 기다리지 않고 바로 오류, 나중에 소리가 나지 않는다", async () => {
    const m = await open();
    m.api.turn.mockRejectedValueOnce(new TutorApiError("UPSTREAM_TIMEOUT"));
    await say(m, "hello");
    expect([has("rp-error-UPSTREAM_TIMEOUT"), m.clock.pending()]).toEqual([true, 0]);
    await tick(m, 60_000);
    expect(said(m)).toEqual([]);
  });
  it("간격 중 '대화 끝내기'를 두 번 눌러도 이동은 1회, 저장에는 내 말만", async () => {
    const m = await open({ gap: 2000 });
    m.api.turn.mockResolvedValueOnce(reply("UNHEARD"));
    await say(m, "I have to go");
    await tick(m, 1500 + 1999);
    const end = screen.getByTestId("rp-end");
    await act(async () => { for (let i = 0; i < 2; i++) end.props.onClick({ stopPropagation() {}, nativeEvent: {} }); });
    await tick(m, 60_000);
    expect([m.nav.push.mock.calls.length, said(m), await saved(m)]).toEqual([1, [], ["I have to go"]]);
  });
  it("간격 2초로 12턴: 매 턴 2초를 지키고 12번째 뒤에 피드백으로 한 번만 간다", async () => {
    const m = await open({ gap: 2000, input: "text" });
    for (let i = 1; i <= 12; i++) {
      m.api.turn.mockResolvedValueOnce(reply(`R${i}`));
      await type(`Line ${i}`);
      await tick(m, 1999);
      expect(said(m)).toHaveLength(i - 1);
      await tick(m, 1);
      expect(said(m)).toHaveLength(i);
      await act(async () => m.tts.finish());
    }
    expect([m.nav.push.mock.calls, m.clock.pending(), (await saved(m)).length]).toEqual([[[`/lesson/${ID}/feedback`]], 0, 24]);
  });
  it("듣기·따라 하기·복습의 재생에는 간격이 없다", async () => {
    const m = await makeServices({ today: () => "2026-12-25" });
    await m.s.repos.settings.setLevel("INT");
    await m.s.repos.settings.set("turnGapMs", 2000);
    useLessonSession.getState().start(ID, 1);
    await m.s.repos.reviews.create({ frontKo: "뜻", contextKo: "카페", backEn: "Can I pay by card?", sourceType: "shadowing", sourceLessonId: "BEG-DAY-01" }, "2026-12-24");
    await renderWith(<ShadowScreen lessonId={ID} />, m.s);
    await fireEvent.press(await screen.findByTestId("shadow-listen"));
    expect(m.tts.spoken).toHaveLength(1);
    await screen.unmount();
    await renderWith(<ReviewScreen />, m.s);
    await fireEvent.press(await screen.findByTestId("review-listen"));
    expect([m.tts.spoken.length, m.clock.pending()]).toEqual([2, 0]);
  });
});

describe("TC-019-50 앱 ↔ 실제 프록시: Gemini 가 가끔 503 (ISS-056·058, REQ-019)", () => {
  const { createApp, FakeProvider } = loadProxy();
  /** null = 상류 503 */
  function proxyApi(steps: unknown[]) {
    let calls = 0;
    const fake = new FakeProvider([]);
    // ProviderError 는 묶음 밖에서 만들 수 없으므로, 큐가 비면 UPSTREAM_ERROR 를 던지는 가짜의 동작을 503 대신 쓴다
    const provider = { id: "x", generateJson: async (r: any) => { calls++; const s = steps.shift(); if (s) fake.push(s); return fake.generateJson(r); } };
    const app = createApp({ provider: () => provider, log: () => {}, retry: { now: () => 0, sleep: async () => {} } });
    const env = { GEMINI_API_KEY: "k", APP_TOKEN: "tok", GEMINI_MODEL_TURN: "t", GEMINI_MODEL_FEEDBACK: "f" };
    const fetchFn = async (url: string, init?: RequestInit) => {
      const body = new TextEncoder().encode(String(init!.body));
      const h = new Map(Object.entries(init!.headers as Record<string, string>).map(([k, x]) => [k.toLowerCase(), x]));
      return app.fetch({ url, method: init!.method, headers: { get: (k: string) => h.get(k.toLowerCase()) ?? null }, arrayBuffer: async () => body.buffer.slice(body.byteOffset, body.byteOffset + body.byteLength) }, env);
    };
    return { calls: () => calls, api: new TutorApiClient({ baseUrl: "https://proxy.test", appToken: "tok", fetchFn, isOnline: async () => true }) };
  }
  it("한 번 503이면 사용자는 오류를 보지 않는다. 두 번이면 '다시 시도', 눌러서 회복하면 횟수가 사라진다", async () => {
    const p = proxyApi([null, { recast: "change rooms", ...reply("You want to change rooms?") }, null, null, null, null, reply("Okay.")]);
    const m = await open({ gap: 0, input: "text", over: { api: p.api } });
    await type("I want change room");
    expect([said(m), p.calls(), S().status]).toEqual([["You want to change rooms?"], 2, "speaking"]);
    await act(async () => m.tts.finish());
    await type("Please");
    expect([has("rp-error-UPSTREAM_ERROR"), has("rp-retry-failed"), p.calls()]).toEqual([true, false, 4]);
    await press("rp-retry");
    expect([has("rp-retry-failed"), p.calls()]).toEqual([true, 6]);
    await press("rp-retry");
    expect([has("rp-error-UPSTREAM_ERROR"), said(m).at(-1)]).toEqual([false, "Okay."]);
    expect(await saved(m)).toEqual(["I want change room", "You want to change rooms?", "Please", "Okay."]);
  });
});

describe("TC-028-50 튜토리얼 (REQ-028)", () => {
  it("인터넷과 마이크 권한이 없어도 똑같이 동작하고, 마이크·AI를 부르지 않는다", async () => {
    const m = await makeServices({ isOnline: async () => false });
    m.stt.perm = "blocked";
    await renderWith(<TutorialScreen />, m.s);
    for (let i = 1; i <= 3; i++) { expect(screen.getByTestId("tut-title").props.children).toBe(ko.tutorial.pages[i - 1].title); await press("tut-next"); }
    await press("tut-start");
    await act(async () => {});
    expect([m.nav.replace.mock.calls, m.stt.requested, m.tts.spoken.length, m.api.turn.mock.calls.length]).toEqual([[["/"]], 0, 0, 0]);
  });
  it.each([1, 2, 3, 4])("%d쪽에서 '건너뛰기' → 홈, 다시 나오지 않게 저장", async (n) => {
    const m = await makeServices();
    await m.s.repos.settings.set("tutorialPending", true);
    await renderWith(<TutorialScreen />, m.s);
    for (let i = 1; i < n; i++) await press("tut-next");
    expect([has("tut-prev"), has("tut-next"), has("tut-start"), has("tut-footnote")]).toEqual([n > 1, n < 4, n === 4, n === 4]);
    await press("tut-skip");
    await act(async () => {});
    expect([m.nav.replace.mock.calls, (await m.s.repos.settings.getAll()).tutorialPending]).toEqual([[["/"]], false]);
  });
  it("설정에서 보고 닫으면 DB의 어떤 표도 바뀌지 않는다", async () => {
    const m = await makeServices();
    await m.s.repos.settings.setLevel("ADV");
    await m.s.repos.progress.markCompleted(ID);
    await m.s.repos.reviews.create({ frontKo: "뜻", contextKo: "카페", backEn: "Hi there.", sourceType: "shadowing", sourceLessonId: ID }, "2026-12-24");
    const dump = async () => {
      const tables = await m.db.getAllAsync<{ name: string }>("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name");
      return JSON.stringify(await Promise.all(tables.map(async (t) => [t.name, await m.db.getAllAsync(`SELECT * FROM "${t.name}"`)])));
    };
    const before = await dump();
    await renderWith(<TutorialScreen fromSettings />, m.s);
    await press("tut-next");
    await press("tut-close");
    await act(async () => {});
    expect([m.nav.back.mock.calls.length, m.nav.replace.mock.calls.length, await dump()]).toEqual([1, 0, before]);
  });
});

describe("TC-060-50 말하기 버튼 (PRD §3.1, ISS-060·052)", () => {
  const FB = { criteria: [], result: "retry" as const, goodPoint: { quote: "", explanationKo: "좋아요" }, corrections: [{ original: "I want change room", corrected: "I want to change rooms.", natural: "Could I switch rooms?", meaningKo: "방을 바꾸고 싶어요.", explanationKo: "to" }], noCorrectionAlternative: null };
  async function screenOf(which: string) {
    const m = await makeServices({ today: () => "2026-12-25" });
    m.stt.perm = "denied";
    await m.s.repos.settings.setLevel("INT");
    useLessonSession.getState().start(ID, 1);
    await m.s.repos.reviews.create({ frontKo: "뜻", contextKo: "카페", backEn: "Can I pay by card?", sourceType: "shadowing", sourceLessonId: "BEG-DAY-01" }, "2026-12-24");
    if (which === "S09") useLessonSession.getState().setFeedback(FB);
    await renderWith({ S07: <ShadowScreen lessonId={ID} />, S08: <RoleplayScreen lessonId={ID} />, S09: <FeedbackScreen lessonId={ID} />, S10: <ReviewScreen /> }[which]!, m.s);
    if (which === "S08") { await fireEvent.press(await screen.findByTestId("rp-start")); await act(async () => m.tts.finish()); }
    await act(async () => {});
    return m;
  }
  // PRD §3.1 표: 마이크를 쓸 수 없음(권한 거부) = 빗금 마이크, 누르면 안내
  it.each([["S07", "shadow-record"], ["S08", "rp-mic"], ["S09", "fb-say-0"], ["S10", "review-speak"]])("%s: 권한을 거부한 상태로 들어오면 빗금 마이크이고, 누르면 이유가 나온다", async (which, id) => {
    await screenOf(which);
    if (has("mic-modal-PERMISSION_DENIED")) await fireEvent.press(screen.getByText("닫기"));
    expect([which, icon(id), screen.getByTestId(id).props.accessibilityLabel]).toEqual([which, "mic.slash.fill", "마이크를 쓸 수 없음"]);
    await press(id);
    await act(async () => {});
    expect(has("mic-modal-PERMISSION_DENIED")).toBe(true);
  });
  it("S09: 거부한 상태에서 눌렀을 때 반드시 이유가 나오고 그 뒤 빗금이 된다", async () => {
    await screenOf("S09");
    await press("fb-say-0");
    await act(async () => {});
    expect([has("mic-modal-PERMISSION_DENIED"), icon("fb-say-0")]).toEqual([true, "mic.slash.fill"]);
  });
});

describe("TC-016-51 설정 화면 (REQ-016)", () => {
  it("설정을 한 번도 바꾸지 않은 사용자의 대화 간격은 1초로 보인다", async () => {
    const m = await makeServices();
    await m.db.runAsync("DELETE FROM setting WHERE key = 'turnGapMs'", []);
    await renderWith(<SettingsScreen />, m.s);
    await screen.findByTestId("set-voice-auto-now");
    expect(["0", "500", "1000", "1500", "2000"].filter((g) => screen.getByTestId(`set-gap-${g}`).props.accessibilityState.selected)).toEqual(["1000"]);
    expect(useSettingsStore.getState().settings.turnGapMs).toBe(1000);
  });
  it("고른 음성으로 미리 듣고, '자동' 미리 듣기는 음성을 지정하지 않고 넘긴다", async () => {
    const m = await makeServices();
    await renderWith(<SettingsScreen />, m.s);
    await screen.findByTestId("set-voice-auto-now");
    await press("set-preview-v2");
    await press("set-preview-default");
    expect(m.tts.spoken.map((x) => x.voiceId)).toEqual(["v2", null]);
  });
});
