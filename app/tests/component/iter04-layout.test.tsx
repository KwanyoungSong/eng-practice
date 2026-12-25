// iter-04 TASK-085 안전 영역 / TASK-086 폰 압축 배치 / TASK-087 연결 회복
import "../helpers/window";
import React from "react";
import { act, fireEvent, screen } from "@testing-library/react-native";
import { AppState, ScrollView, StyleSheet, Text } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import { render } from "@testing-library/react-native";
import { Screen } from "../../src/components/ui";
import { RoleplayScreen } from "../../src/screens/RoleplayScreen";
import { ServicesProvider } from "../../src/services/context";
import { TutorApiError, watchOnline } from "../../src/services/tutorApi";
import { useConversationSession } from "../../src/state/conversationSession";
import { useLessonSession } from "../../src/state/lessonSession";
import { useSettingsStore } from "../../src/state/settingsStore";
import { fakeKeyboard } from "../helpers/keyboard";
import { makeServices, resetStores } from "../helpers/services";
import { setWindow } from "../helpers/window";

const ID = "INT-TRV-01";
const LAND = { top: 0, left: 62, right: 62, bottom: 21 };
const PORT = { top: 62, left: 0, right: 0, bottom: 34 };
let kb: ReturnType<typeof fakeKeyboard>;
beforeEach(() => { resetStores(); setWindow(390, 844); kb = fakeKeyboard(); });
afterEach(() => jest.restoreAllMocks());

const S = () => useConversationSession.getState();
const css = (n: any) => StyleSheet.flatten(n.props.style) ?? {};
/** ScrollView 내용의 여백 */
const content = (n: any) => StyleSheet.flatten(n.props.contentContainerStyle);
const press = (id: string) => fireEvent.press(screen.getByTestId(id));
const reply = (text: string) => ({ reply: text, shouldEnd: false, clarification: false, sayThis: null });

describe("TASK-085 Screen 안전 영역", () => {
  const pads = () => { const { paddingTop, paddingLeft, paddingRight, paddingBottom } = css(screen.getByTestId("child").parent); return [paddingTop, paddingLeft, paddingRight, paddingBottom]; };
  const ui = (p = {}) => <Screen {...p}><Text testID="child">x</Text></Screen>;
  const within = (v: typeof LAND | null, p = {}) => render(<SafeAreaInsetsContext.Provider value={v}>{ui(p)}</SafeAreaInsetsContext.Provider>);
  it.each([["기본", {}], ["maxWidth", { maxWidth: 720 }], ["스크롤 없음", { scroll: false }]])("%s: 62/62/37, 좌우 0이면 16/16, Provider 없으면 16", async (_n, p) => {
    await within(LAND, p);
    expect(pads()).toEqual([16, 62, 62, 37]);
    await screen.unmount();
    await within({ ...PORT, bottom: 0 }, p);
    expect(pads()).toEqual([16, 16, 16, 16]);
    await screen.unmount();
    await render(ui(p));
    expect(pads()).toEqual([16, 16, 16, 16]);
  });
});

async function open(o: { input?: "voice" | "text"; insets?: typeof LAND; online?: () => Promise<boolean> } = {}) {
  const m = await makeServices(o.online ? { isOnline: o.online } : {});
  await m.s.repos.settings.setLevel("INT");
  await m.s.repos.settings.set("inputMode", o.input ?? "text");
  useLessonSession.getState().start(ID, 1);
  await useSettingsStore.getState().load(m.s.repos.settings);
  const tree = () => (
    <SafeAreaInsetsContext.Provider value={o.insets ?? PORT}>
      <ServicesProvider value={m.s}><RoleplayScreen lessonId={ID} /></ServicesProvider>
    </SafeAreaInsetsContext.Provider>
  );
  await render(tree());
  await screen.findByTestId("rp-start");
  await act(async () => {});
  /** 창 크기를 바꾸고 다시 그린다 (회전) */
  const resize = async (w: number, h: number) => { setWindow(w, h); await screen.rerender(tree()); };
  return { m, resize };
}
async function begin(m: any) {
  await press("rp-start");
  await act(async () => m.tts.finish());
}
const HIDDEN = ["rp-goal-toggle", "rp-turn", "rp-toggle-input", "rp-hint", "rp-subs", "rp-end", "rp-dev-latency"];
const compactShown = () => !!screen.queryByTestId("rp-kb-hide");

describe("TASK-086 S08 폰 압축 배치 (852×393 + 키보드)", () => {
  it("입력 줄만 남고 입력창·보내기·키보드 닫기가 한 줄, 아래 여백 0", async () => {
    setWindow(852, 393);
    const { m } = await open({ insets: LAND });
    await begin(m);
    expect(css(screen.getByTestId("rp-controls"))).toMatchObject({ flexShrink: 1, paddingBottom: 21 });
    expect(css(screen.getByTestId("rp-controls"))).not.toHaveProperty("maxHeight");
    await kb.show();
    for (const id of HIDDEN) expect([id, screen.queryByTestId(id)]).toEqual([id, null]);
    const row = screen.getByTestId("rp-input").parent!;
    expect(css(row).flexDirection).toBe("row");
    for (const id of ["rp-send", "rp-kb-hide"]) expect(screen.getByTestId(id).parent).toBe(row);
    expect(screen.queryByTestId("rp-edit-cancel")).toBeNull();
    expect(css(screen.getByTestId("rp-controls"))).toMatchObject({ flexShrink: 1, paddingBottom: 0 });
    expect(css(screen.getByTestId("rp-controls"))).not.toHaveProperty("maxHeight");
    expect(screen.getByTestId("rp-transcript")).toBeTruthy();
    await press("rp-kb-hide");
    expect(kb.dismiss).toHaveBeenCalledTimes(1);
  });
  it("키보드를 내리면 원래 배치. 글과 입력창·자막 인스턴스가 유지되고 자막은 맨 아래로", async () => {
    setWindow(852, 393);
    const { m } = await open({ insets: LAND });
    await begin(m);
    await fireEvent.changeText(screen.getByTestId("rp-input"), "Could I change");
    const input = screen.getByTestId("rp-input");
    const list = screen.getByTestId("rp-transcript");
    const toEnd = jest.spyOn(ScrollView.prototype as any, "scrollToEnd").mockImplementation(() => {});
    for (const step of [kb.show, kb.hide, kb.show, kb.hide]) {
      toEnd.mockClear();
      await step();
      expect(compactShown()).toBe(step === kb.show);
      expect(toEnd).toHaveBeenCalled();
      toEnd.mockClear();
      await kb.settle(); // 칸 높이는 키보드 애니메이션이 끝나야 정해진다
      expect(toEnd).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId("rp-input")).toBe(input);
      expect(screen.getByTestId("rp-transcript")).toBe(list);
      expect(input.props.value).toBe("Could I change");
    }
    for (const id of HIDDEN.slice(0, -1)) expect([id, !!screen.queryByTestId(id)]).toEqual([id, true]);
  });
  it("키보드를 켠 채 세로 ↔ 가로로 돌려도 입력창이 유지됨", async () => {
    const { m, resize } = await open();
    await begin(m);
    await kb.show();
    const input = screen.getByTestId("rp-input");
    expect(compactShown()).toBe(false);
    await resize(844, 390);
    expect(compactShown()).toBe(true);
    await resize(390, 844);
    expect(compactShown()).toBe(false);
    expect(screen.getByTestId("rp-input")).toBe(input);
  });
  it("고치는 중 + 1000자 초과: 안내는 입력 줄 안에 짧게, 취소가 같은 줄, 입력창 최대 64 → 취소하면 닫힘", async () => {
    setWindow(852, 393);
    const { m } = await open({ input: "voice", insets: LAND });
    await begin(m);
    await press("rp-mic");
    await act(async () => m.stt.say("word ".repeat(260), null));
    expect(css(screen.getByTestId("rp-input")).maxHeight).toBe(120);
    await kb.show();
    const row = screen.getByTestId("rp-input").parent!;
    expect(screen.getByTestId("rp-edit-cancel").parent).toBe(row);
    const note = screen.getByTestId("rp-too-long");
    expect(note.parent).toBe(row);
    expect(note.props.children).toBe("1299/1000자");
    expect(note.props.accessibilityLabel).toBe("문장이 길어요. 1000자까지 보낼 수 있어요 (지금 1299자)");
    expect(css(screen.getByTestId("rp-input")).maxHeight).toBe(64);
    expect(screen.getByTestId("rp-send").props.accessibilityState.disabled).toBe(true);
    await fireEvent.changeText(screen.getByTestId("rp-input"), "Short now.");
    expect(screen.queryByTestId("rp-too-long")).toBeNull();
    expect(screen.getByTestId("rp-send").props.accessibilityState.disabled).toBe(false);
    await press("rp-edit-cancel");
    expect(screen.queryByTestId("rp-input")).toBeNull();
  });
  it("압축 배치에서 보내고 오류가 나면 키보드를 닫는다. 세로에서는 닫지 않는다", async () => {
    for (const [w, h, times] of [[852, 393, 1], [390, 844, 0]]) {
      resetStores();
      setWindow(w, h);
      const { m } = await open();
      m.api.turn.mockRejectedValueOnce(new TutorApiError("UPSTREAM_ERROR"));
      await begin(m);
      await fireEvent.changeText(screen.getByTestId("rp-input"), "Hello.");
      await kb.show();
      kb.dismiss.mockClear();
      await press("rp-send");
      expect(screen.getByTestId("rp-retry")).toBeTruthy();
      expect(kb.dismiss).toHaveBeenCalledTimes(times);
      await screen.unmount();
      await kb.hide();
    }
  });
  it.each([["폰 세로", 390, 844], ["짧은 폰 세로", 375, 667], ["태블릿 가로", 1180, 820], ["태블릿 세로", 820, 1180]])("%s: 키보드가 보여도 기존 배치, 아래 여백만 0", async (_n, w, h) => {
    setWindow(w, h);
    const { m } = await open();
    await begin(m);
    await kb.show();
    expect(compactShown()).toBe(false);
    for (const id of ["rp-turn", "rp-hint", "rp-end", "rp-toggle-input", "rp-send"]) expect(screen.getByTestId(id)).toBeTruthy();
    expect(css(screen.getByTestId("rp-controls"))).toMatchObject({ flexShrink: 1, paddingBottom: 0 });
    expect(css(screen.getByTestId("rp-controls"))).not.toHaveProperty("maxHeight");
  });
  it("좌우 안전 영역: 목표 줄·자막 62, 컨트롤 62. 세로는 16·12", async () => {
    for (const [insets, wide, ctl] of [[LAND, 62, 62], [PORT, 16, 12]] as const) {
      resetStores();
      const { m } = await open({ insets });
      await begin(m);
      expect(content(screen.getByTestId("rp-transcript"))).toMatchObject({ paddingLeft: wide, paddingRight: wide });
      expect(css(screen.getByTestId("rp-goal-toggle").parent!.parent)).toMatchObject({ paddingLeft: wide, paddingRight: wide });
      let n: any = screen.getByTestId("rp-hint");
      while (!n.props.contentContainerStyle) n = n.parent;
      expect(content(n)).toMatchObject({ paddingLeft: ctl, paddingRight: ctl });
      await screen.unmount();
    }
  });
  it("화면을 나가면 키보드 구독 해제", async () => {
    await open();
    expect(kb.listeners()).toBeGreaterThan(0);
    await screen.unmount();
    expect(kb.listeners()).toBe(0);
  });
});

describe("TASK-087 S08 연결 회복 (ISS-042)", () => {
  const disabled = () => screen.getByTestId("rp-start").props.accessibilityState.disabled;
  const deferred = () => { let resolve!: (v: boolean) => void; const p = new Promise<boolean>((r) => (resolve = r)); return { p, resolve }; };
  it("오프라인 진입 → 온라인 알림 → 시작이 켜지고 시작 대사 재생", async () => {
    const { m } = await open({ online: async () => false });
    expect(disabled()).toBe(true);
    expect(screen.getByTestId("rp-offline")).toBeTruthy();
    await act(async () => m.net.emit(true));
    expect(disabled()).toBe(false);
    expect(screen.queryByTestId("rp-offline")).toBeNull();
    await press("rp-start");
    expect(m.tts.spoken).toHaveLength(1);
  });
  it("시작 전에 끊기면 다시 비활성, 나가면 구독 해제", async () => {
    const { m } = await open();
    await act(async () => m.net.emit(false));
    expect(disabled()).toBe(true);
    expect(m.net.listeners()).toBe(1);
    await screen.unmount();
    expect(m.net.listeners()).toBe(0);
  });
  it("앱이 앞으로 돌아오면 다시 확인", async () => {
    const cbs: ((s: string) => void)[] = [];
    const remove = jest.fn();
    jest.spyOn(AppState, "addEventListener").mockImplementation(((_e: string, cb: any) => { cbs.push(cb); return { remove }; }) as any);
    let up = false;
    await open({ online: async () => up });
    expect(disabled()).toBe(true);
    up = true;
    await act(async () => cbs.forEach((cb) => cb("background")));
    expect(disabled()).toBe(true);
    await act(async () => cbs.forEach((cb) => cb("active")));
    expect(disabled()).toBe(false);
    await screen.unmount();
    expect(remove).toHaveBeenCalled();
  });
  it("늦게 끝난 확인은 더 새로운 알림을 덮지 않음", async () => {
    const d = deferred();
    const { m } = await open({ online: () => d.p });
    await act(async () => m.net.emit(true));
    await act(async () => d.resolve(false));
    expect(disabled()).toBe(false);
  });
  it("대화 중의 연결 알림은 상태를 바꾸지 않음", async () => {
    const { m } = await open();
    m.api.turn.mockResolvedValueOnce(reply("Sure."));
    await begin(m);
    await act(async () => m.net.emit(false));
    expect(S().status).toBe("idle");
    await fireEvent.changeText(screen.getByTestId("rp-input"), "Hello.");
    await press("rp-send");
    expect(S()).toMatchObject({ status: "speaking", turns: 1 });
  });
  it("watchOnline: 처음 확인과 같은 판정식, 해제", () => {
    const Network = require("expo-network");
    const remove = jest.fn();
    Network.addNetworkStateListener.mockReturnValueOnce({ remove });
    const seen: boolean[] = [];
    const off = watchOnline((o) => seen.push(o));
    const emit = Network.addNetworkStateListener.mock.calls.at(-1)[0];
    for (const e of [{ isConnected: true, isInternetReachable: true }, { isConnected: true }, { isConnected: true, isInternetReachable: false }, { isConnected: false }]) emit(e);
    expect(seen).toEqual([true, true, false, false]);
    off();
    expect(remove).toHaveBeenCalledTimes(1);
  });
});
