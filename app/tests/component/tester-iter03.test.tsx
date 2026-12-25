// tester iter-03: 발화 0개 종료·긴 발화·힌트 경합, 저장 전부 실패, 마이크 확인 예외, S09/S13 표시 조합, 날짜 경계
import "../helpers/window";
import React from "react";
import { act, fireEvent, screen, within } from "@testing-library/react-native";
import { RoleplayScreen } from "../../src/screens/RoleplayScreen";
import { FeedbackScreen } from "../../src/screens/FeedbackScreen";
import { DoneScreen } from "../../src/screens/DoneScreen";
import { ShadowScreen } from "../../src/screens/ShadowScreen";
import { ReviewScreen } from "../../src/screens/ReviewScreen";
import { ProgressScreen } from "../../src/screens/ProgressScreen";
import { LessonStartScreen } from "../../src/screens/LessonStartScreen";
import { ConversationDetailScreen } from "../../src/screens/ConversationDetailScreen";
import { TutorApiClient } from "../../src/services/tutorApi";
import { makeServices, renderWith, resetStores } from "../helpers/services";
import { loadProxy } from "../helpers/proxy";
import { setWindow } from "../helpers/window";
import { useLessonSession } from "../../src/state/lessonSession";
import { useConversationSession } from "../../src/state/conversationSession";
import { useSettingsStore } from "../../src/state/settingsStore";

const { createApp, FakeProvider } = loadProxy();
const ID = "INT-TRV-01";
let warn: jest.SpyInstance;
beforeEach(() => { resetStores(); setWindow(390, 844); warn = jest.spyOn(console, "warn").mockImplementation(() => {}); });
afterEach(() => warn.mockRestore());

const S = () => useConversationSession.getState();
const L = () => useLessonSession.getState();
const reply = (text: string, extra = {}) => ({ reply: text, shouldEnd: false, clarification: false, sayThis: null, ...extra });
const deferred = () => { let resolve!: (v: any) => void; const p = new Promise<any>((r) => (resolve = r)); return { p, resolve }; };
const boom = async () => { throw new Error("disk full"); };
const press = (id: string) => fireEvent.press(screen.getByTestId(id));
/** 끝나지 않거나 실패하는 onPress 를 기다리지 않고 누른다 */
const tap = (id: string) => act(async () => { screen.getByTestId(id).props.onClick({ stopPropagation() {}, nativeEvent: {} }); });

/** 앱 클라이언트 → 실제 프록시 라우터 → 가짜 LLM. bodies = 프록시가 받은 요청 본문 */
function proxyApi(replies: unknown[]) {
  const statuses: number[] = [];
  const bodies: any[] = [];
  const fake = new FakeProvider(replies);
  const app = createApp({ provider: () => fake, log: (e: any) => statuses.push(e.status) });
  const env = { GEMINI_API_KEY: "k", APP_TOKEN: "tok", GEMINI_MODEL_TURN: "t", GEMINI_MODEL_FEEDBACK: "f" } as any;
  const fetchFn = async (url: string, init?: RequestInit) => {
    bodies.push(JSON.parse(String(init!.body)));
    const body = new TextEncoder().encode(String(init!.body));
    const headers = new Map(Object.entries(init!.headers as Record<string, string>).map(([k, v]) => [k.toLowerCase(), v]));
    return app.fetch({ url, method: init!.method, headers: { get: (k: string) => headers.get(k.toLowerCase()) ?? null }, arrayBuffer: async () => body.buffer.slice(body.byteOffset, body.byteOffset + body.byteLength) } as any, env);
  };
  return { statuses, bodies, api: new TutorApiClient({ baseUrl: "https://proxy.test", appToken: "tok", fetchFn, isOnline: async () => true }) };
}
async function begin(over = {}, prepare: (m: any) => void | Promise<void> = () => {}) {
  const m = await makeServices(over);
  await m.s.repos.settings.setLevel("INT");
  await prepare(m);
  L().start(ID, 1, 0);
  await renderWith(<RoleplayScreen lessonId={ID} />, m.s);
  await press((await screen.findByTestId("rp-start")).props.testID);
  await act(async () => m.tts.finish());
  return m;
}
async function say(m: any, text: string) {
  await press("rp-mic");
  await act(async () => m.stt.say(text, null));
}
const fb = {
  criteria: ["C1", "C2", "C3", "C4"].map((id) => ({ id, met: id === "C1", quote: id === "C1" ? "I want change room" : null })),
  goodPoint: { quote: "I want change room", explanationKo: "좋아요" },
  corrections: [{ original: "I want change room", corrected: "I want to change rooms.", natural: "Could I switch rooms?", meaningKo: "방을 바꾸고 싶어요.", explanationKo: "to 필요" }],
  noCorrectionAlternative: null,
};

describe("TC-008-3x 종료·긴 발화·힌트가 겹칠 때 (ISS-026·028·031)", () => {
  it("TC-008-30 0개 안내 + 긴 발화 고치기 + 힌트 대기 → 계속하면 셋 다 이어지고, 보내면 실제 프록시가 200", async () => {
    const p = proxyApi([reply("I see."), { hints: [{ en: "Late hint.", ko: "늦은 힌트" }] }]) // 힌트 요청은 gate 뒤에 나간다;
    const gate = deferred();
    const realHint = p.api.hint.bind(p.api);
    p.api.hint = (async (r: any) => { await gate.p; return realHint(r); }) as any;
    const m = await begin({ api: p.api });
    const long = "word ".repeat(260).trim(); // 1299자
    await tap("rp-hint");
    await say(m, long);
    await press("rp-end");
    expect(screen.getByTestId("rp-noturns")).toBeTruthy();
    expect(p.bodies).toHaveLength(0);
    await press("rp-noturns-continue");
    expect(screen.getByTestId("rp-input").props.value).toBe(long);
    expect(screen.getByTestId("rp-too-long")).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId("rp-input"), long.slice(0, 1000).trim());
    await press("rp-send");
    await act(async () => gate.resolve(null));
    expect(screen.queryByText(/Late hint/)).toBeNull(); // 새 발화 뒤에 온 이전 맥락의 힌트
    expect(p.statuses).toEqual([200, 200]);
    expect(S()).toMatchObject({ turns: 1, status: "speaking" });
  });
  it("TC-008-31 2턴째 긴 발화를 고치다 끝내기 → 보내지 않은 문장은 피드백·기록에 없음", async () => {
    const p = proxyApi([reply("OK."), fb]);
    const m = await begin({ api: p.api });
    await say(m, "I want change room");
    await act(async () => m.tts.finish());
    await say(m, "zzz ".repeat(300));
    await press("rp-end");
    expect(m.nav.push).toHaveBeenLastCalledWith(`/lesson/${ID}/feedback`);
    await screen.unmount();
    await renderWith(<FeedbackScreen lessonId={ID} />, m.s);
    await screen.findByTestId("fb-result");
    expect(JSON.stringify(p.bodies[1].history)).not.toContain("zzz");
    expect((await m.s.repos.conversations.get(L().conversationId!))!.utterances).toHaveLength(3);
  });
  it("TC-008-32 발화 0개로 나가기 → 프록시 요청 0회", async () => {
    const p = proxyApi([]);
    const m = await begin({ api: p.api });
    await press("rp-end");
    await press("rp-noturns-leave");
    expect(m.nav.push).toHaveBeenCalledWith(`/lesson/${ID}/done`);
    expect(p.bodies).toHaveLength(0);
  });
  it("TC-011-30 힌트 대기 중 전송 뒤 고치기(발화 회수) → 이전 힌트를 버리고 다시 요청 가능", async () => {
    const m = await begin();
    const h = deferred();
    m.api.hint.mockReturnValueOnce(h.p).mockResolvedValueOnce({ hints: [{ en: "Fresh." }] });
    m.api.turn.mockReturnValueOnce(new Promise(() => {}));
    await tap("rp-hint");
    await say(m, "wrong");
    await press("rp-edit");
    await act(async () => h.resolve({ hints: [{ en: "Old." }] }));
    expect(screen.queryByText("• Old.")).toBeNull();
    await press("rp-hint");
    expect(screen.getByText("• Fresh.")).toBeTruthy();
  });
});

describe("TC-003·013-3x 완료 기준과 저장 실패 (ISS-029·031·035)", () => {
  it("TC-003-30 이미 완료한 레슨을 다시 열어 발화 없이 나가도 완료가 유지됨", async () => {
    const m = await makeServices();
    await m.s.repos.settings.setLevel("INT");
    await m.s.repos.progress.markCompleted(ID);
    await renderWith(<LessonStartScreen lessonId={ID} />, m.s);
    await press((await screen.findByTestId("lesson-start")).props.testID);
    expect((await m.s.repos.progress.all())[ID]).toMatchObject({ status: "completed", completedCount: 1 });
  });
  it("TC-013-30 학습 흐름의 쓰기가 모두 실패해도 시작 → 대화 → 피드백 → 마무리 → 홈, 안내 1회", async () => {
    const p = proxyApi([reply("OK."), fb]);
    const m = await begin({ api: p.api }, (x) => {
      const r = x.s.repos;
      for (const [o, k] of [[r.progress, "markInProgress"], [r.progress, "markCompleted"], [r.progress, "recordShadow"], [r.conversations, "start"], [r.conversations, "addUtterance"], [r.conversations, "end"], [r.conversations, "saveFeedback"], [r.reviews, "create"], [r.study, "addSeconds"]] as any[])
        jest.spyOn(o, k).mockImplementation(boom);
    });
    await say(m, "I want change room");
    await press("rp-end");
    await screen.unmount();
    await renderWith(<FeedbackScreen lessonId={ID} />, m.s);
    expect(await screen.findByTestId("fb-corr-0")).toBeTruthy();
    await press("fb-next");
    await screen.unmount();
    await renderWith(<DoneScreen lessonId={ID} />, m.s);
    expect((await screen.findByTestId("done-cards")).props.children).toBe("새 복습 카드 0개");
    expect(screen.getAllByTestId("done-save-failed")).toHaveLength(1);
    await press("done-home");
    expect(m.nav.replace).toHaveBeenCalledWith("/");
    expect(p.statuses).toEqual([200, 200]);
  });
  it("TC-013-31 다음 레슨에는 이전 레슨의 저장 실패 안내가 남지 않음", async () => {
    const m = await makeServices();
    L().start(ID, 1);
    L().markSaveFailed();
    L().start("INT-DAY-01", 1);
    await renderWith(<DoneScreen lessonId="INT-DAY-01" />, m.s);
    await screen.findByTestId("done-home");
    expect(screen.queryByTestId("done-save-failed")).toBeNull();
  });
});

describe("TC-018-3x 마이크 확인이 예외를 던질 때 (REQ-018)", () => {
  it("TC-018-30 S09 다시 말해 보기: 카드가 가려진 채 멈추지 않아야 한다", async () => {
    const m = await makeServices();
    await m.s.repos.settings.setLevel("INT");
    L().start(ID, 1);
    S().addLine({ speaker: "user", text: "I want change room" });
    m.api.feedback.mockResolvedValue({ ...fb, result: "retry" });
    await renderWith(<FeedbackScreen lessonId={ID} />, m.s);
    await screen.findByTestId("fb-say-0");
    // 처리되지 않은 거부가 jest 를 끝내지 않도록 여기서 받는다
    const p = Promise.reject(new Error("native")); p.catch(() => {});
    m.stt.permission = (() => p) as any;
    const onUnhandled = () => {};
    process.on("unhandledRejection", onUnhandled);
    await tap("fb-say-0");
    await act(() => new Promise<void>((r) => setTimeout(r, 20)));
    process.off("unhandledRejection", onUnhandled);
    expect({ hidden: !!screen.queryByTestId("fb-recall-0"), listening: m.stt.listening }).toEqual({ hidden: false, listening: false });
  });
  it.each(["S07", "S10"])("TC-018-31 %s: 말하기를 누르면 듣기 시작 또는 안내가 있어야 한다", async (which) => {
    const m = await makeServices({ today: () => "2026-12-25" });
    await m.s.repos.settings.setLevel("INT");
    L().start(ID, 1);
    await m.s.repos.reviews.create({ frontKo: "앞", contextKo: "호텔", backEn: "For here, please.", sourceType: "shadowing", sourceLessonId: ID }, "2026-12-24");
    const p = Promise.reject(new Error("native")); p.catch(() => {});
    m.stt.permission = (() => p) as any;
    const onUnhandled = () => {};
    process.on("unhandledRejection", onUnhandled);
    await renderWith(which === "S07" ? <ShadowScreen lessonId={ID} /> : <ReviewScreen />, m.s);
    const btn = which === "S07" ? "shadow-record" : "review-speak";
    await screen.findByTestId(btn);
    await press(btn);
    await act(() => new Promise<void>((r) => setTimeout(r, 20)));
    process.off("unhandledRejection", onUnhandled);
    const guided = !!screen.queryByTestId(/^mic-modal-/) || !!screen.queryByTestId(/-empty$/);
    expect(m.stt.listening || guided).toBe(true);
  });
});

describe("TC-015·016-3x 기록 표시 (ISS-032·037)", () => {
  const data = { ...fb, result: "retry" as const, goodPoint: { quote: "I want change room", explanationKo: "좋아요" } };
  it.each([["BEG", true], ["BEG", false], ["INT", true], ["INT", false], ["ADV", true], ["ADV", false]] as const)("TC-016-30 대화 레벨 %s · 한국어 설명 %s: S09와 S13의 교정 카드가 같음", async (level, help) => {
    const m = await makeServices();
    await m.s.repos.settings.setLevel(level);
    const cid = await m.s.repos.conversations.start(ID, level);
    await m.s.repos.conversations.saveFeedback(cid, data);
    L().start(ID, 1);
    L().setFeedback(data);
    const texts = (p: string) => within(screen.getByTestId(`${p}-corr-0`)).getAllByText(/./).map((n: any) => [n.props.children].flat().join("")).filter((t) => !t.startsWith("뜻: ") && t !== "다시 말해 보기");
    await m.s.repos.settings.set("koreanHelp", help);
    await renderWith(<FeedbackScreen lessonId={ID} />, m.s);
    await screen.findByTestId("fb-corr-0");
    const s09 = texts("fb");
    await screen.unmount();
    await renderWith(<ConversationDetailScreen conversationId={cid} />, m.s);
    await screen.findByTestId("cd-corr-0");
    expect(useSettingsStore.getState().settings.koreanHelp).toBe(help);
    expect(texts("cd")).toEqual(s09);
    expect(s09.some((t) => t.includes("Could I switch rooms?"))).toBe(level !== "BEG");
    expect(s09.some((t) => t.includes("to 필요"))).toBe(help);
  });
  it.each([["2026-12-24T14:59:59Z", "2026-12-24"], ["2026-12-24T15:00:00Z", "2026-12-25"], ["2026-12-31T15:30:00Z", "2027-01-01"]])("TC-015-30 %s → %s", async (iso, day) => {
    const m = await makeServices();
    const cid = await m.s.repos.conversations.start(ID, "INT");
    await m.s.repos.conversations.end(cid, "user_end", 1, 0);
    await m.db.runAsync("UPDATE conversation SET started_at = ? WHERE id = ?", [iso, cid]);
    await renderWith(<ProgressScreen />, m.s);
    expect(await screen.findByText(`${day} · 1턴`)).toBeTruthy();
  });
});
