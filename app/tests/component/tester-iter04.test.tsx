// tester iter-04: 압축 배치·연결·마이크 상태가 겹칠 때, 실제 DeviceStt 로 S09 버튼, 재생과 마이크 확인의 겹침, 뜻 판정 → 복습 카드
import "../helpers/window";
import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import { RoleplayScreen } from "../../src/screens/RoleplayScreen";
import { FeedbackScreen } from "../../src/screens/FeedbackScreen";
import { DoneScreen } from "../../src/screens/DoneScreen";
import { ReviewScreen } from "../../src/screens/ReviewScreen";
import { ShadowScreen } from "../../src/screens/ShadowScreen";
import { ServicesProvider } from "../../src/services/context";
import { DeviceStt } from "../../src/services/speech";
import { TutorApiError } from "../../src/services/tutorApi";
import { useConversationSession } from "../../src/state/conversationSession";
import { useLessonSession } from "../../src/state/lessonSession";
import { useSettingsStore } from "../../src/state/settingsStore";
import { usableMeaning } from "../../src/lib/meaning";
import { BundledContentSource } from "../../src/content/source";
import * as Sr from "../mocks/expo-speech-recognition";
import { fakeKeyboard } from "../helpers/keyboard";
import { makeServices, renderWith, resetStores } from "../helpers/services";
import { setWindow } from "../helpers/window";

const ID = "INT-TRV-01";
const LAND = { top: 0, left: 47, right: 47, bottom: 21 };
let kb: ReturnType<typeof fakeKeyboard>;
beforeEach(() => { resetStores(); setWindow(390, 844); Sr.__reset(); kb = fakeKeyboard(); });
afterEach(() => jest.restoreAllMocks());

const S = () => useConversationSession.getState();
const L = () => useLessonSession.getState();
const has = (id: string) => !!screen.queryByTestId(id);
const press = (id: string) => fireEvent.press(screen.getByTestId(id));
const disabled = (id: string) => screen.getByTestId(id).props.accessibilityState.disabled;
const reply = (text: string, extra = {}) => ({ reply: text, shouldEnd: false, clarification: false, sayThis: null, ...extra });
const deferred = () => { let resolve!: (v: any) => void; const p = new Promise<any>((r) => (resolve = r)); return { p, resolve }; };

async function roleplay(over = {}) {
  setWindow(844, 390);
  const m = await makeServices(over);
  await m.s.repos.settings.setLevel("INT");
  await m.s.repos.settings.set("inputMode", "text");
  L().start(ID, 1);
  await useSettingsStore.getState().load(m.s.repos.settings);
  const tree = () => <SafeAreaInsetsContext.Provider value={LAND}><ServicesProvider value={m.s}><RoleplayScreen lessonId={ID} /></ServicesProvider></SafeAreaInsetsContext.Provider>;
  await render(tree());
  await screen.findByTestId("rp-start");
  await act(async () => {});
  return { ...m, resize: async (w: number, h: number) => { setWindow(w, h); await screen.rerender(tree()); } };
}
const type = (t: string) => fireEvent.changeText(screen.getByTestId("rp-input"), t);

describe("TC-008-4x 폰 압축 배치로 대화하기 (ISS-011, REQ-008·009·019)", () => {
  it("TC-008-40 키보드를 올린 채 3턴: 매 턴 입력창·보내기가 남고 한 번 눌러 전송", async () => {
    const m = await roleplay();
    m.api.turn.mockImplementation(async () => reply("Sure. Anything else?"));
    await press("rp-start");
    await act(async () => m.tts.finish());
    await kb.show();
    for (let i = 1; i <= 3; i++) {
      expect([has("rp-kb-hide"), has("rp-input"), has("rp-send")]).toEqual([true, true, true]);
      await type(`Line ${i}.`);
      expect(disabled("rp-send")).toBe(false);
      await press("rp-send");
      expect(m.api.turn).toHaveBeenCalledTimes(i);
      expect(disabled("rp-send")).toBe(true); // AI가 말하는 동안
      await act(async () => m.tts.finish());
      expect(disabled("rp-send")).toBe(true); // 빈 입력은 보낼 수 없다 (iter-05 ISS-068)
    }
    expect(S().turns).toBe(3);
  });
  it("TC-008-41 압축 배치 오류 → 키보드 닫힘 → 다시 시도 성공, 자막 보존", async () => {
    const m = await roleplay();
    m.api.turn.mockRejectedValueOnce(new TutorApiError("UPSTREAM_ERROR")).mockResolvedValueOnce(reply("Okay."));
    await press("rp-start");
    await act(async () => m.tts.finish());
    await kb.show();
    await type("I want change room.");
    await press("rp-send");
    expect(kb.dismiss).toHaveBeenCalledTimes(1);
    await kb.hide(); // 실제 기기에서는 dismiss 가 이 알림을 보낸다
    expect([has("rp-kb-hide"), has("rp-hint"), has("rp-end"), has("rp-text-1")]).toEqual([false, true, true, true]);
    await press("rp-retry");
    expect(S().lines.map((l) => l.text)).toEqual([expect.any(String), "I want change room.", "Okay."]);
  });
  it.each([["폰 가로", 844, 390], ["폰 세로", 390, 844]])("TC-019-41 %s: '다시 시도'가 여러 번 실패해도 누를 때마다 같은 발화를 다시 보내고, 성공하면 대화가 이어짐 (사용자 제보)", async (_n, w, h) => {
    const m = await roleplay();
    await m.resize(w, h);
    for (let i = 0; i < 4; i++) m.api.turn.mockRejectedValueOnce(new TutorApiError("UPSTREAM_ERROR"));
    m.api.turn.mockResolvedValueOnce(reply("Got it."));
    await press("rp-start");
    await act(async () => m.tts.finish());
    await type("I want change room.");
    await press("rp-send");
    for (let i = 1; i <= 3; i++) {
      expect(has("rp-error-UPSTREAM_ERROR")).toBe(true);
      await press("rp-retry");
      expect(m.api.turn).toHaveBeenCalledTimes(1 + i);
      expect(m.api.turn.mock.calls[i][0]).toEqual(m.api.turn.mock.calls[0][0]); // 이력·발화·턴 번호가 같다
    }
    await press("rp-retry");
    expect(has("rp-error-UPSTREAM_ERROR")).toBe(false);
    expect(S()).toMatchObject({ status: "speaking", turns: 1 });
    await act(async () => m.tts.finish());
    expect(S().status).toBe("idle");
  });
  it("TC-019-42 '다시 시도'를 누른 뒤 응답을 기다리는 동안 오류 문구가 사라짐", async () => {
    const m = await roleplay();
    m.api.turn.mockRejectedValueOnce(new TutorApiError("UPSTREAM_ERROR")).mockReturnValueOnce(new Promise(() => {}));
    await press("rp-start");
    await act(async () => m.tts.finish());
    await type("Hello.");
    await press("rp-send");
    await fireEvent.press(screen.getByTestId("rp-retry"));
    expect([has("rp-retry"), S().status]).toEqual([false, "sending"]);
  });
  it("TC-008-42 압축 배치에서 마지막 응답 → 피드백으로 이동", async () => {
    const m = await roleplay();
    m.api.turn.mockResolvedValueOnce(reply("Good night!", { shouldEnd: true }));
    await press("rp-start");
    await act(async () => m.tts.finish());
    await kb.show();
    await type("Thank you, bye.");
    await press("rp-send");
    await act(async () => m.tts.finish());
    expect(m.nav.push).toHaveBeenCalledWith(`/lesson/${ID}/feedback`);
  });
  it.each([[480, false], [479, true], [440, true]])("TC-008-43 경계: 창 높이 %i → 압축 %s", async (h, compact) => {
    const m = await roleplay();
    await press("rp-start");
    await act(async () => m.tts.finish());
    await kb.show();
    await m.resize(956, h);
    expect(has("rp-kb-hide")).toBe(compact);
  });
  it("TC-019-40 연결이 여러 번 바뀌면 마지막 상태를 따르고, 끊긴 동안 누르면 시작하지 않음", async () => {
    const m = await roleplay({ isOnline: async () => false });
    for (const o of [true, false, true, false]) await act(async () => m.net.emit(o));
    expect(disabled("rp-start")).toBe(true);
    await press("rp-start");
    expect(m.tts.spoken).toHaveLength(0);
    await act(async () => m.net.emit(true));
    await press("rp-start");
    expect(m.tts.spoken).toHaveLength(1);
  });
});

const corr = (over = {}) => ({ original: "I want change room", corrected: "I want to change rooms.", natural: "Could I switch rooms?", meaningKo: "방을 바꾸고 싶어요.", explanationKo: "want 뒤에는 to change rooms", ...over });
async function feedback(corrections: object[], over = {}) {
  const m = await makeServices(over);
  await m.s.repos.settings.setLevel("INT");
  const cid = await m.s.repos.conversations.start(ID, "INT");
  L().start(ID, 1);
  L().setConversation(cid);
  S().addLine({ speaker: "user", text: "I want change room" });
  m.api.feedback.mockResolvedValue({ criteria: [], result: "retry", goodPoint: { quote: null, explanationKo: "좋아요" }, corrections, noCorrectionAlternative: null });
  await renderWith(<FeedbackScreen lessonId={ID} />, m.s);
  await screen.findByTestId("fb-say-0");
  return m;
}

describe("TC-012-4x 다시 말해 보기, 실제 DeviceStt (ISS-043, REQ-012·018)", () => {
  it("TC-012-40 말한 뒤 '다 말했어요' → 인식된 문장으로 채점", async () => {
    await feedback([corr()], { stt: new DeviceStt() });
    await press("fb-say-0");
    await act(async () => Sr.__emit("result", { isFinal: false, results: [{ transcript: "I want to change rooms" }] }));
    await press("fb-say-stop-0");
    expect(Sr.ExpoSpeechRecognitionModule.stop).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("fb-say-result-0").props.children).toBe("성공 · 일치율 100%");
  });
  it("TC-012-41 아무 말 없이 '다 말했어요' → 다시 말해 주세요, 점수 없음", async () => {
    await feedback([corr()], { stt: new DeviceStt() });
    await press("fb-say-0");
    await press("fb-say-stop-0");
    expect([has("fb-say-empty-0"), has("fb-say-result-0")]).toEqual([true, false]);
  });
  it("TC-012-42 '그만두기' → 늦게 온 결과를 무시하고, 다른 교정을 바로 말할 수 있음", async () => {
    await feedback([corr(), corr({ corrected: "Second answer here.", meaningKo: "두 번째" })], { stt: new DeviceStt() });
    await press("fb-say-0");
    expect(disabled("fb-say-1")).toBe(true);
    await press("fb-say-cancel-0");
    await act(async () => { Sr.__emit("result", { isFinal: true, results: [{ transcript: "I want to change rooms" }] }); Sr.__emit("end"); });
    expect([has("fb-say-result-0"), has("fb-say-empty-0"), disabled("fb-say-1")]).toEqual([false, false, false]);
    await press("fb-say-1");
    await act(async () => Sr.__emit("result", { isFinal: true, results: [{ transcript: "second answer here" }] }));
    await press("fb-say-stop-1");
    expect(screen.getByTestId("fb-say-result-1").props.children).toBe("성공 · 일치율 100%");
    expect(has("fb-say-result-0")).toBe(false);
  });
  it("TC-012-43 '다 말했어요' 뒤 결과가 오기 전 '그만두기'와 화면 이동", async () => {
    for (const leave of ["fb-say-cancel-0", "fb-next"]) {
      resetStores();
      const m = await feedback([corr()]);
      await press("fb-say-0");
      const h = m.stt.handlers!;
      await press("fb-say-stop-0");
      await press(leave);
      expect(m.stt.cancelled).toBe(1);
      expect(m.stt.handlers).toBeNull();
      expect(h).toBeTruthy();
      expect([has("fb-recall-0"), has("fb-say-result-0")]).toEqual([false, false]);
      await screen.unmount();
    }
  });
});

describe("TC-018-4x 마이크 확인과 재생이 겹칠 때 (ISS-040·027)", () => {
  it.each([["S07", "shadow-record", "shadow-listen"], ["S10", "review-speak", "review-listen"]])("TC-018-40 %s: 다시 확인하는 중 정답을 재생해도 듣기가 시작되면 멈춤", async (which, btn, play) => {
    const m = await makeServices({ today: () => "2026-12-25" });
    await m.s.repos.settings.setLevel("INT");
    L().start(ID, 1);
    await m.s.repos.reviews.create({ frontKo: "앞", contextKo: "호텔", backEn: "For here, please.", sourceType: "shadowing", sourceLessonId: ID }, "2026-12-24");
    m.stt.permission = async () => { throw new Error("native"); };
    await renderWith(which === "S07" ? <ShadowScreen lessonId={ID} /> : <ReviewScreen />, m.s);
    await screen.findByTestId(btn);
    await act(async () => {});
    const d = deferred();
    m.stt.permission = () => d.p;
    await press(btn);
    await press(play);
    expect(m.tts.spoken).toHaveLength(1);
    const stop = jest.spyOn(m.tts, "stop");
    let stoppedFirst = false;
    const listen = m.stt.listen.bind(m.stt);
    m.stt.listen = (a, o) => { stoppedFirst = stop.mock.calls.length > 0; return listen(a, o); };
    await act(async () => d.resolve("granted"));
    expect([m.stt.listening, stoppedFirst]).toEqual([true, true]);
  });
});

describe("TC-013-4x 뜻을 못 쓰는 교정 (ISS-044, REQ-013·014)", () => {
  it("TC-013-40 마무리에서 만든 카드가 복습 화면에 정답 없이 나옴", async () => {
    const m = await makeServices();
    L().start(ID, 1);
    L().setFeedback({ criteria: [], result: "retry", goodPoint: { quote: "", explanationKo: "" }, noCorrectionAlternative: null, corrections: [corr({ meaningKo: "" }), corr({ original: "Room is noise", corrected: "The room is noisy.", meaningKo: "The room is noisy (방이 시끄러워요)" })] });
    await renderWith(<DoneScreen lessonId={ID} />, m.s);
    await screen.findByTestId("done-cards");
    await screen.unmount();
    m.s.today = () => "2026-12-25";
    await renderWith(<ReviewScreen />, m.s);
    const front = (await screen.findByTestId("review-front")).props.children;
    expect(front).toMatch(/^내 문장을 고쳐서 다시 말해 보세요/);
    expect(screen.queryByText(/I want to change rooms|want 뒤에는/)).toBeNull();
    expect((await m.s.repos.reviews.all()).every((c) => !c.frontKo.includes(c.backEn.replace(".", "")))).toBe(true);
  });
  it("TC-013-41 레슨 9개의 실제 뜻(목표 표현·따라 하기)은 모두 그대로 쓸 수 있음 (과잉 차단 없음)", async () => {
    const src = new BundledContentSource();
    const blocked: string[] = [];
    let n = 0;
    for (const lv of ["BEG", "INT", "ADV"]) for (const si of ["BIZ", "DAY", "TRV"]) {
      const l = await src.getLesson(`${lv}-${si}-01`);
      for (const x of [...l.targetExpressions, ...l.shadowing]) { n++; if (x.ko && !usableMeaning(x.ko, x.en)) blocked.push(`${x.en} / ${x.ko}`); }
    }
    expect(n).toBeGreaterThan(100);
    expect(blocked).toEqual([]);
  });
});
