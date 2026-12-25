// iter-05 TASK-106 대화 간격·재시도 표시 / TASK-107 S08 높이 배분. 시간은 모두 FakeClock
import "../helpers/window";
import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { ROLEPLAY_TIMING } from "../../src/components/useRoleplayLoop";
import { turnLatency } from "../../src/lib/latency";
import { FeedbackScreen } from "../../src/screens/FeedbackScreen";
import { RoleplayScreen } from "../../src/screens/RoleplayScreen";
import { ServicesProvider } from "../../src/services/context";
import { TutorApiError } from "../../src/services/tutorApi";
import { useConversationSession } from "../../src/state/conversationSession";
import { useLessonSession } from "../../src/state/lessonSession";
import { useSettingsStore } from "../../src/state/settingsStore";
import type { TurnGapMs } from "../../src/data/repos/settings";
import { fakeKeyboard } from "../helpers/keyboard";
import { makeServices, renderWith, resetStores } from "../helpers/services";
import { setWindow } from "../helpers/window";

const ID = "INT-TRV-01";
beforeEach(() => { resetStores(); setWindow(390, 844); });
afterEach(() => { ROLEPLAY_TIMING.editHoldMs = 1500; jest.restoreAllMocks(); });
const S = () => useConversationSession.getState();
const has = (id: string) => !!screen.queryByTestId(id);
const press = (id: string) => fireEvent.press(screen.getByTestId(id));
const css = (id: string) => StyleSheet.flatten(screen.getByTestId(id).props.style) as any;
const disabled = (id: string) => screen.getByTestId(id).props.accessibilityState.disabled;
const reply = (text: string, extra = {}) => ({ reply: text, shouldEnd: false, clarification: false, sayThis: null, ...extra });
const deferred = () => { let resolve!: (v: any) => void; let reject!: (e: any) => void; const p = new Promise<any>((a, b) => { resolve = a; reject = b; }); return { p, resolve, reject }; };
type M = Awaited<ReturnType<typeof open>>;

async function open(o: { gap?: TurnGapMs; hold?: number; input?: "voice" | "text" } = {}) {
  const m = await makeServices();
  await m.s.repos.settings.setLevel("INT");
  await m.s.repos.settings.set("turnGapMs", o.gap ?? 1000);
  await m.s.repos.settings.set("inputMode", o.input ?? "voice");
  useLessonSession.getState().start(ID, 1);
  await useSettingsStore.getState().load(m.s.repos.settings);
  const tree = () => <ServicesProvider value={m.s}><RoleplayScreen lessonId={ID} /></ServicesProvider>;
  await render(tree());
  await press((await screen.findByTestId("rp-start")).props.testID);
  expect(m.tts.spoken).toHaveLength(1); // 시작 대사에는 간격이 없다
  await act(async () => m.tts.finish());
  ROLEPLAY_TIMING.editHoldMs = o.hold ?? 1500;
  return { ...m, resize: async (w: number, h: number) => { setWindow(w, h); await screen.rerender(tree()); } };
}
const say = async (m: M, t: string) => { await press("rp-mic"); await act(async () => m.stt.say(t, null)); };
const type = async (t: string) => { await fireEvent.changeText(screen.getByTestId("rp-input"), t); await press("rp-send"); };
const tick = (m: M, ms: number) => act(async () => m.clock.advance(ms));
/** (응답이 온 뒤 부른다) ms 가 지나기 1ms 전까지는 말하지 않고, ms 에 바로 말한다 */
async function speaksAt(m: M, ms: number, text: string) {
  const n = S().turns; // 지금까지 말한 수 = 시작 대사 + 앞 턴
  if (ms > 0) {
    await tick(m, ms - 1);
    expect(m.tts.spoken).toHaveLength(n);
    expect(S().status).toBe("sending");
    await tick(m, 1);
  }
  expect(m.tts.spoken.slice(n).map((x) => x.text)).toEqual([text]);
}
const saved = async (m: M) => (await m.s.repos.conversations.get(useLessonSession.getState().conversationId!))!.utterances.slice(1).map((u) => u.text);

describe("TASK-106 대화 간격", () => {
  it("음성: 응답이 빨리 오면 고치기 창 1.5초 + 간격 1초", async () => {
    const m = await open();
    m.api.turn.mockResolvedValueOnce(reply("R1"));
    await say(m, "hello");
    expect(has("rp-edit")).toBe(true);
    await tick(m, 1500);
    expect([has("rp-edit"), disabled("rp-mic"), S().lines.length, has("rp-thinking")]).toEqual([false, true, 2, false]);
    expect(await saved(m)).toEqual([]); // 들려주기 전에는 저장하지 않는다
    await speaksAt(m, 1000, "R1");
    expect(S().lines[2].text).toBe("R1");
    expect(await saved(m)).toEqual(["hello", "R1"]);
  });
  it("음성: 응답이 2.4초에 오면 3.4초에 말함", async () => {
    const m = await open();
    const d = deferred();
    m.api.turn.mockReturnValueOnce(d.p);
    await say(m, "hello");
    await tick(m, 2400);
    await act(async () => d.resolve(reply("R1")));
    await speaksAt(m, 1000, "R1");
  });
  it.each([0, 500, 1000, 1500, 2000] as const)("텍스트: 간격 %s", async (gap) => {
    const m = await open({ gap, input: "text" });
    m.api.turn.mockResolvedValueOnce(reply("R1"));
    await type("hello");
    await speaksAt(m, gap, "R1");
    await act(async () => m.tts.finish());
    expect([S().status, m.clock.pending()]).toEqual(["idle", 0]); // 사용자 차례가 될 때는 간격이 없다
  });
  it("고친 문장과 재시도: 응답이 온 때부터 간격만", async () => {
    const m = await open();
    m.api.turn.mockReturnValueOnce(new Promise(() => {})).mockRejectedValueOnce(new TutorApiError("UPSTREAM_ERROR")).mockResolvedValueOnce(reply("R1"));
    await say(m, "helo");
    await press("rp-edit");
    await type("hello");
    expect(has("rp-error-UPSTREAM_ERROR")).toBe(true); // 오류는 간격 없이 바로
    await press("rp-retry");
    await speaksAt(m, 1000, "R1");
    m.api.turn.mockReturnValueOnce(new Promise(() => {})).mockResolvedValueOnce(reply("R2"));
    await act(async () => m.tts.finish());
    await say(m, "ok");
    await press("rp-edit");
    await type("okay");
    await speaksAt(m, 1000, "R2");
  });
  it("마지막 응답에도 간격, 말이 끝나면 바로 피드백", async () => {
    const m = await open({ input: "text" });
    m.api.turn.mockResolvedValueOnce(reply("Bye!", { shouldEnd: true }));
    await type("thanks");
    await speaksAt(m, 1000, "Bye!");
    expect(m.nav.push).not.toHaveBeenCalled();
    await act(async () => m.tts.finish());
    expect(m.nav.push).toHaveBeenCalledWith(`/lesson/${ID}/feedback`);
  });
  it("간격 중 끝내기 → 듣지 못한 응답은 자막·저장·피드백 요청에 없고 사용자 발화는 있음", async () => {
    const m = await open({ input: "text" });
    m.api.turn.mockResolvedValueOnce(reply("UNHEARD"));
    m.api.feedback.mockReturnValue(new Promise(() => {}));
    await type("I have to go");
    await tick(m, 500);
    await press("rp-end");
    await tick(m, 60_000);
    expect(m.nav.push.mock.calls).toEqual([[`/lesson/${ID}/feedback`]]);
    expect([m.tts.spoken.length, S().lines.map((l) => l.text).slice(1), await saved(m)]).toEqual([1, ["I have to go"], ["I have to go"]]);
    await screen.unmount();
    await renderWith(<FeedbackScreen lessonId={ID} />, m.s);
    await act(async () => {});
    const sent = JSON.stringify(m.api.feedback.mock.calls[0][0].history);
    expect([sent.includes("I have to go"), sent.includes("UNHEARD")]).toEqual([true, false]);
  });
  it("간격 중 화면 이탈 → 재생·저장 없음, 남은 타이머 없음", async () => {
    const m = await open({ input: "text" });
    m.api.turn.mockResolvedValueOnce(reply("R1"));
    await type("hello");
    await screen.unmount();
    expect(m.clock.pending()).toBe(0);
    m.clock.advance(60_000);
    expect(m.tts.spoken).toHaveLength(1);
    expect(await saved(m)).not.toContain("R1");
  });
  it("'생각 중…': 간격 중 3초가 지나면 나타나고, 이미 보이면 말할 때까지 유지", async () => {
    const m = await open({ gap: 2000, input: "text" });
    const d = deferred();
    m.api.turn.mockReturnValueOnce(d.p);
    await type("hello");
    await tick(m, 2500);
    await act(async () => d.resolve(reply("R1")));
    await tick(m, 499);
    expect(has("rp-thinking")).toBe(false);
    await tick(m, 1);
    expect(has("rp-thinking")).toBe(true);
    await tick(m, 1499);
    expect(has("rp-thinking")).toBe(true);
    await tick(m, 1);
    expect([has("rp-thinking"), m.tts.spoken.length]).toEqual([false, 2]);
  });
  it("설정을 바꾸면 다음에 시작하는 간격부터", async () => {
    const m = await open({ input: "text" });
    m.api.turn.mockResolvedValueOnce(reply("R1")).mockResolvedValueOnce(reply("R2"));
    const set = (g: TurnGapMs) => act(async () => useSettingsStore.getState().update(m.s.repos.settings, "turnGapMs", g));
    await type("one");
    await set(2000); // 이미 시작한 간격은 그대로
    await speaksAt(m, 1000, "R1");
    await act(async () => m.tts.finish());
    await type("two");
    await speaksAt(m, 2000, "R2");
  });
  it("지연 계측: 간격만 빼고 고치기 창 1.5초는 남김", async () => {
    const m = await open();
    m.api.turn.mockResolvedValueOnce(reply("R1"));
    await say(m, "hello");
    await tick(m, 1500);
    await tick(m, 1000);
    expect(turnLatency.samples.at(-1)).toBe(1500);
  });
});

describe("TASK-106 재시도 표시 (ISS-058)", () => {
  const err = () => new TutorApiError("UPSTREAM_ERROR");
  const failed = () => screen.queryByTestId("rp-retry-failed")?.props.children ?? null;
  it("누르면 바로 '다시 시도하는 중…', 3초 뒤 '생각 중…', 또 실패하면 횟수", async () => {
    const m = await open({ input: "text" });
    m.api.turn.mockRejectedValueOnce(err());
    await type("hello");
    expect(failed()).toBeNull(); // 첫 실패에는 횟수가 없다
    for (const n of [1, 2]) {
      const d = deferred();
      m.api.turn.mockReturnValueOnce(d.p);
      await press("rp-retry");
      expect(screen.getByTestId("rp-retrying").props.children).toBe("다시 시도하는 중…");
      await tick(m, 3000);
      expect([has("rp-retrying"), has("rp-thinking")]).toEqual([false, true]);
      await act(async () => d.reject(err()));
      expect([has("rp-retrying"), has("rp-thinking"), failed()]).toEqual([false, false, `다시 시도했지만 또 실패했어요 (${n}번째)`]);
      expect(screen.getByText("AI 응답에 실패했어요")).toBeTruthy();
    }
    m.api.turn.mockResolvedValueOnce(reply("R1")).mockRejectedValueOnce(err());
    await press("rp-retry");
    await tick(m, 1000);
    await act(async () => m.tts.finish());
    await type("again");
    expect([has("rp-error-UPSTREAM_ERROR"), failed()]).toEqual([true, null]); // 성공하면 0으로
  });
});

describe("TASK-107 S08 높이 배분", () => {
  it("세 배치 모두 입력창과 보내기가 같은 줄이고, 오가도 입력창이 다시 만들어지지 않음", async () => {
    const kb = fakeKeyboard();
    const m = await open({ input: "text" });
    const input = screen.getByTestId("rp-input");
    const sameRow = () => {
      expect(screen.getByTestId("rp-input")).toBe(input);
      expect(screen.getByTestId("rp-send").parent).toBe(input.parent);
      expect((StyleSheet.flatten(input.parent!.props.style) as any).flexDirection).toBe("row");
      return css("rp-transcript").minHeight;
    };
    expect(sameRow()).toBe(96);
    await m.resize(844, 390);
    expect(sameRow()).toBe(64);
    expect(css("rp-hint").minHeight).toBe(44);
    await kb.show();
    expect(sameRow()).toBe(0);
    await kb.hide();
    await m.resize(1180, 820);
    await m.resize(390, 844);
    expect(css("rp-controls").maxHeight).toBeUndefined();
  });
  it("압축 자막: 여백 2, 글자 15·줄 19, 폭 100%, 이름은 화면 낭독기에만", async () => {
    setWindow(844, 390);
    const kb = fakeKeyboard();
    await open({ input: "text" });
    expect(screen.getByText("Sam")).toBeTruthy();
    await kb.show();
    expect(screen.queryByText("Sam")).toBeNull();
    expect(css("rp-line-0")).toMatchObject({ paddingVertical: 2, maxWidth: "100%" });
    expect(css("rp-text-0")).toMatchObject({ fontSize: 15, lineHeight: 19 });
    // 한 줄짜리 자막 2개: 글자 19×2 + 말풍선 여백 2×3(맨 위 여백은 잘려도 됨) + 칸 아래 여백 2 + 사이 = 46 ≤ 47
    const { gap, paddingVertical } = StyleSheet.flatten(screen.getByTestId("rp-transcript").props.contentContainerStyle) as any;
    expect(19 * 2 + 2 * 3 + paddingVertical + gap * 2).toBeLessThanOrEqual(47);
    const t = screen.getByTestId("rp-text-0").props;
    expect(t.accessibilityLabel).toBe(`Sam: ${t.children}`);
  });
  it.each(["", "   ", "\n "])("빈 글(%j)은 보낼 수 없음, 글이 있으면 가능", async (blank) => {
    const m = await open({ input: "text" });
    await fireEvent.changeText(screen.getByTestId("rp-input"), blank);
    expect(disabled("rp-send")).toBe(true);
    await press("rp-send");
    expect(m.api.turn).not.toHaveBeenCalled();
    await fireEvent.changeText(screen.getByTestId("rp-input"), " hi ");
    expect(disabled("rp-send")).toBe(false);
  });
  it("음성으로 고치는 중에도 다 지우면 보낼 수 없음", async () => {
    const m = await open();
    m.api.turn.mockReturnValueOnce(new Promise(() => {}));
    await say(m, "hello");
    await press("rp-edit");
    expect(disabled("rp-send")).toBe(false);
    await fireEvent.changeText(screen.getByTestId("rp-input"), " ");
    expect(disabled("rp-send")).toBe(true);
  });
  it("평소 배치의 1000자 안내는 입력 줄 위의 전문", async () => {
    await open({ input: "text" });
    await fireEvent.changeText(screen.getByTestId("rp-input"), "a".repeat(1001));
    expect(screen.getByTestId("rp-too-long").props.children).toBe("문장이 길어요. 1000자까지 보낼 수 있어요 (지금 1001자)");
    expect(screen.getByTestId("rp-too-long").parent).not.toBe(screen.getByTestId("rp-input").parent);
  });
});
