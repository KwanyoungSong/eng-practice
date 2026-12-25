// iter-05 TASK-105 MicButton / TASK-108 말하기 버튼 4화면 적용 / TASK-101 교정·대안이 모두 없을 때의 S09·S13
import "../helpers/window";
import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { MicButton, MicButtonProps, MicState } from "../../src/components/MicButton";
import { ConversationDetailScreen } from "../../src/screens/ConversationDetailScreen";
import { FeedbackScreen } from "../../src/screens/FeedbackScreen";
import { ReviewScreen } from "../../src/screens/ReviewScreen";
import { RoleplayScreen } from "../../src/screens/RoleplayScreen";
import { ShadowScreen } from "../../src/screens/ShadowScreen";
import { useConversationSession } from "../../src/state/conversationSession";
import { useLessonSession } from "../../src/state/lessonSession";
import { fakeKeyboard } from "../helpers/keyboard";
import { makeServices, renderWith, resetStores } from "../helpers/services";
import { setWindow } from "../helpers/window";

const ID = "INT-TRV-01";
beforeEach(() => { resetStores(); setWindow(390, 844); });
afterEach(() => jest.restoreAllMocks());
const press = (id: string) => fireEvent.press(screen.getByTestId(id));
const has = (id: string) => !!screen.queryByTestId(id);
const L = () => useLessonSession.getState();
const deferred = () => { let resolve!: (v: any) => void; const p = new Promise<any>((r) => (resolve = r)); return { p, resolve }; };
/** 버튼 안의 아이콘 이름, 화면 낭독기 이름, 비활성, 옆의 상태 글자 */
function look(id: string) {
  const b = screen.getByTestId(id);
  const icon = (b as any).queryAll((n: any) => n.type === "SymbolView")[0].props.name.ios;
  return [icon, b.props.accessibilityLabel, !!b.props.accessibilityState.disabled, screen.queryByTestId(`${id}-status`)?.props.children ?? null];
}

describe("TASK-105 MicButton", () => {
  const show = (state: MicState, p: Partial<MicButtonProps> = {}) => render(<MicButton testID="b" state={state} onPress={() => {}} {...p} />);
  it.each([
    ["idle", "mic.fill", "말하기", false, null],
    ["checking", "mic.fill", "마이크 확인 중", true, "마이크 확인 중…"],
    ["listening", "stop.fill", "다 말했어요", false, "듣는 중…"],
    ["waiting", "mic.fill", "결과를 기다리는 중…", true, "결과를 기다리는 중…"],
    ["disabled", "mic.fill", "말하기", true, null],
    ["unavailable", "mic.slash.fill", "마이크를 쓸 수 없음", false, null],
  ] as const)("%s: 아이콘 %s, 이름 '%s', 비활성 %s, 글자 %s", async (state, ...want) => {
    await show(state);
    expect(look("b")).toEqual(want);
    expect(!!screen.getByTestId("b").props.accessibilityState.busy).toBe(state === "checking");
    expect(!!screen.queryByText("다 말했어요")).toBe(state === "listening");
  });
  it("누름: 비활성 상태에서는 0회, 나머지는 1회", async () => {
    for (const [state, n] of [["idle", 1], ["listening", 1], ["unavailable", 1], ["checking", 0], ["waiting", 0], ["disabled", 0]] as const) {
      const onPress = jest.fn();
      await show(state, { onPress });
      await press("b");
      expect([state, onPress.mock.calls.length]).toEqual([state, n]);
      await screen.unmount();
    }
  });
  it("누르는 영역 44pt 이상, 이름과 기다리는 글자 바꾸기", async () => {
    for (const size of [56, 48] as const) {
      await show("idle", { size, a11yLabel: "다시 말해 보기" });
      const st = StyleSheet.flatten(screen.getByTestId("b").props.style) as any;
      expect([st.minWidth, st.minHeight]).toEqual([size, size]);
      expect(look("b")[1]).toBe("다시 말해 보기");
      await screen.unmount();
    }
    await show("waiting", { waitingText: "채점 중…" });
    expect(look("b")).toEqual(["mic.fill", "채점 중…", true, "채점 중…"]);
  });
});

const IDLE = ["mic.fill", "말하기", false, null];
const LISTENING = ["stop.fill", "다 말했어요", false, "듣는 중…"];
const WAITING = ["mic.fill", "결과를 기다리는 중…", true, "결과를 기다리는 중…"];
const CHECKING = ["mic.fill", "마이크 확인 중", true, "마이크 확인 중…"];
const BLOCKED = ["mic.slash.fill", "마이크를 쓸 수 없음", false, null];
const card = { frontKo: "카드로 계산해도 되나요?", contextKo: "카페", backEn: "Can I pay by card?", sourceType: "shadowing" as const, sourceLessonId: "BEG-DAY-01" };

async function open(which: "S07" | "S08" | "S10") {
  const m = await makeServices({ today: () => "2026-12-25" });
  await m.s.repos.settings.setLevel("INT");
  L().start(ID, 1);
  await m.s.repos.reviews.create(card, "2026-12-24");
  await renderWith({ S07: <ShadowScreen lessonId={ID} />, S08: <RoleplayScreen lessonId={ID} />, S10: <ReviewScreen /> }[which], m.s);
  if (which === "S08") {
    await press((await screen.findByTestId("rp-start")).props.testID);
    await act(async () => m.tts.finish());
  } else await screen.findByTestId(which === "S07" ? "shadow-record" : "review-speak");
  await act(async () => {});
  return m;
}

describe.each([["S07", "shadow-record", "shadow-stop"], ["S08", "rp-mic", "rp-mic"], ["S10", "review-speak", "review-stop"]] as const)("TASK-108 %s 말하기 버튼", (which, idle, stop) => {
  it("대기 → 듣는 중 → 다 말했어요 → 결과 기다림(두 번 눌러도 1회) → 결과", async () => {
    const m = await open(which);
    m.api.turn.mockReturnValue(new Promise(() => {}));
    expect(look(idle)).toEqual(IDLE);
    const stopped = jest.fn();
    const listen = m.stt.listen.bind(m.stt);
    m.stt.listen = (a, o) => ({ ...listen(a, o), stop: stopped });
    await press(idle);
    expect(look(stop)).toEqual(LISTENING);
    await press(stop);
    expect(look(stop)).toEqual(WAITING);
    await press(stop);
    expect(stopped).toHaveBeenCalledTimes(1);
    await act(async () => m.stt.say("can i pay by card"));
    expect(has(`${stop}-status`)).toBe(false);
  });
  it("듣는 중 권한 오류 → 안내와 '쓸 수 없음' → 눌러도 거부면 다시 안내, 켜지면 확인 뒤 듣기", async () => {
    const m = await open(which);
    await press(idle);
    await act(async () => m.stt.fail("PERMISSION_DENIED"));
    expect(has("mic-modal-PERMISSION_DENIED")).toBe(true);
    expect(look(idle)).toEqual(BLOCKED);
    await fireEvent.press(screen.getByText("닫기"));
    m.stt.perm = "denied";
    await press(idle);
    await act(async () => {});
    expect([has("mic-modal-PERMISSION_DENIED"), m.stt.listening]).toEqual([true, false]);
    await fireEvent.press(screen.getByText("닫기"));
    const d = deferred();
    m.stt.permission = () => d.p;
    await act(async () => { screen.getByTestId(idle).props.onClick({ stopPropagation() {}, nativeEvent: {} }); });
    expect(look(idle)).toEqual(CHECKING);
    await act(async () => d.resolve("granted"));
    expect(look(stop)).toEqual(LISTENING);
  });
});

describe("TASK-108 S08", () => {
  it("AI가 말하는 동안과 보내는 동안은 '잠시 사용 불가', 확인 중에는 입력 전환도 막음", async () => {
    const m = await open("S08");
    m.api.turn.mockResolvedValueOnce({ reply: "Sure.", shouldEnd: false, clarification: false, sayThis: null });
    await press("rp-mic");
    await act(async () => m.stt.say("hello"));
    expect(look("rp-mic")).toEqual(["mic.fill", "말하기", true, null]);
    await act(async () => m.tts.finish());
    await press("rp-mic");
    await act(async () => m.stt.fail("NETWORK"));
    await fireEvent.press(screen.getByText("닫기"));
    const d = deferred();
    m.stt.permission = () => d.p;
    await act(async () => { screen.getByTestId("rp-mic").props.onClick({ stopPropagation() {}, nativeEvent: {} }); });
    expect(screen.getByTestId("rp-toggle-input").props.accessibilityState.disabled).toBe(true);
    await press("rp-end"); // 확인 중에 끝내면
    await act(async () => d.resolve("granted"));
    expect(m.stt.listening).toBe(false); // 늦은 확인이 듣기를 시작하지 않는다
  });
  it("압축 배치(폰 가로 + 키보드)에서는 말하기 버튼이 없고, 닫으면 48로 돌아옴", async () => {
    setWindow(844, 390);
    const kb = fakeKeyboard();
    await open("S08");
    expect((StyleSheet.flatten(screen.getByTestId("rp-mic").props.style) as any).minHeight).toBe(48);
    await kb.show();
    expect(has("rp-mic")).toBe(false);
    await kb.hide();
    expect(look("rp-mic")).toEqual(IDLE);
  });
});

describe("TASK-108 S10 그만두기 (ISS-052)", () => {
  it.each([["듣는 중", false], ["결과를 기다리는 중", true]])("%s 그만두기 → 채점·저장 없음, 다음 복습일 그대로, 늦은 결과 무시, 다시 말할 수 있음", async (_n, afterStop) => {
    const m = await open("S10");
    const apply = jest.spyOn(m.s.repos.reviews, "applyResult");
    const [before] = await m.s.repos.reviews.all();
    await press("review-speak");
    const late = m.stt.handlers!;
    if (afterStop) await press("review-stop");
    await press("review-cancel");
    expect(m.stt.cancelled).toBe(1);
    await act(async () => { late.onFinal("can i pay by card", null); late.onError("NETWORK"); });
    expect(screen.queryByTestId(/^mic-modal-/)).toBeNull();
    expect([has("review-result"), has("review-cancel"), apply.mock.calls.length]).toEqual([false, false, 0]);
    expect(await m.s.repos.reviews.all()).toEqual([before]);
    expect(look("review-speak")).toEqual(IDLE);
    await press("review-speak");
    await act(async () => m.stt.say("can i pay by card"));
    expect(apply).toHaveBeenCalledTimes(1);
  });
});

const fb = (corrections: object[]) => ({ criteria: [], result: "retry" as const, goodPoint: { quote: null, explanationKo: "좋아요" }, corrections, noCorrectionAlternative: null });
async function feedback(corrections: object[]) {
  const m = await makeServices();
  await m.s.repos.settings.setLevel("INT");
  const cid = await m.s.repos.conversations.start(ID, "INT");
  L().start(ID, 1);
  L().setConversation(cid);
  useConversationSession.getState().addLine({ speaker: "user", text: "I want change room" });
  m.api.feedback.mockResolvedValue(fb(corrections));
  await renderWith(<FeedbackScreen lessonId={ID} />, m.s);
  await screen.findByTestId("fb-next");
  return { m, cid };
}
const corr = (en: string) => ({ original: "I want change room", corrected: en, natural: "Could I switch rooms?", meaningKo: "방을 바꾸고 싶어요.", explanationKo: "설명" });

describe("TASK-108 S09", () => {
  it("이름은 '다시 말해 보기', 결과 뒤 '다시 말하기'. 옆의 글자는 그대로, 다른 카드는 말하는 동안 비활성", async () => {
    const { m } = await feedback([corr("I want to change rooms."), corr("I need a new room.")]);
    expect(look("fb-say-0")).toEqual(["mic.fill", "다시 말해 보기", false, null]);
    expect(screen.getByTestId("fb-say-text-0").props.children).toBe("다시 말해 보기");
    await press("fb-say-0");
    expect(look("fb-say-stop-0")).toEqual(LISTENING);
    expect(look("fb-say-1").slice(0, 3)).toEqual(["mic.fill", "말하기", true]);
    await press("fb-say-stop-0");
    expect(look("fb-say-stop-0")).toEqual(WAITING);
    await act(async () => m.stt.say("I want to change rooms"));
    expect(look("fb-say-0")).toEqual(["mic.fill", "다시 말하기", false, null]);
    expect(screen.getByTestId("fb-say-text-0").props.children).toBe("다시 말해 보기");
  });
  it("마이크 거부 → 안내와 '쓸 수 없음', 다시 눌러 통과하면 풀림", async () => {
    const { m } = await feedback([corr("I want to change rooms.")]);
    m.stt.perm = "denied";
    await press("fb-say-0");
    expect(has("mic-modal-PERMISSION_DENIED")).toBe(true);
    expect(look("fb-say-0")).toEqual(BLOCKED);
    await fireEvent.press(screen.getByText("닫기"));
    m.stt.perm = "granted";
    await press("fb-say-0");
    await press("fb-say-cancel-0");
    expect(look("fb-say-0")[0]).toBe("mic.fill");
  });
});

it("TASK-101 교정도 대안도 없으면 S09와 S13이 오류 없이 보임", async () => {
  const { m, cid } = await feedback([]);
  expect(screen.queryByTestId("fb-corr-0")).toBeNull();
  expect(screen.getByTestId("fb-next")).toBeTruthy();
  await screen.unmount();
  await renderWith(<ConversationDetailScreen conversationId={cid} />, m.s);
  expect(await screen.findByTestId("cd-feedback")).toBeTruthy();
});
