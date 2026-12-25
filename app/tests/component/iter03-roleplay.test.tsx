// iter-03 역할극: TASK-073 저장 실패 / 074 긴 발화 / 075 발화 0개 종료 / 076 힌트 순번 / 077 태블릿 안내 위치
import "../helpers/window";
import { inspect } from "node:util";
import React from "react";
import { act, fireEvent, screen } from "@testing-library/react-native";
import { ScrollView } from "react-native";
import { RoleplayScreen } from "../../src/screens/RoleplayScreen";
import { FeedbackScreen } from "../../src/screens/FeedbackScreen";
import { DoneScreen } from "../../src/screens/DoneScreen";
import { makeServices, renderWith, resetStores } from "../helpers/services";
import { loadProxy } from "../helpers/proxy";
import { setWindow } from "../helpers/window";
import { useLessonSession } from "../../src/state/lessonSession";
import { useConversationSession } from "../../src/state/conversationSession";
import { MAX_USER_TEXT, TutorApiError } from "../../src/services/tutorApi";

const ID = "INT-TRV-01";
let warn: jest.SpyInstance;
beforeEach(() => { resetStores(); setWindow(390, 844); warn = jest.spyOn(console, "warn").mockImplementation(() => {}); });
afterEach(() => warn.mockRestore());

const S = () => useConversationSession.getState();
const L = () => useLessonSession.getState();
const reply = (text: string, extra = {}) => ({ reply: text, shouldEnd: false, clarification: false, sayThis: null, ...extra });
const deferred = () => { let resolve!: (v: any) => void; let reject!: (e: any) => void; const p = new Promise<any>((a, b) => { resolve = a; reject = b; }); return { p, resolve, reject }; };
const boom = async () => { throw new Error("disk full"); };
type M = Awaited<ReturnType<typeof makeServices>>;

async function open(prepare: (m: M) => void | Promise<void> = () => {}) {
  const m = await makeServices();
  await m.s.repos.settings.setLevel("INT");
  await prepare(m);
  L().start(ID, 1);
  await renderWith(<RoleplayScreen lessonId={ID} />, m.s);
  await screen.findByTestId("rp-start");
  await act(async () => {});
  return m;
}
async function begin(prepare?: (m: M) => void | Promise<void>) {
  const m = await open(prepare);
  await fireEvent.press(screen.getByTestId("rp-start"));
  await act(async () => m.tts.finish());
  return m;
}
const press = (id: string) => fireEvent.press(screen.getByTestId(id));
/** onPress 의 Promise 를 기다리지 않고 누른다 (응답 대기 상태를 보려고) */
const tap = (id: string) => act(async () => { screen.getByTestId(id).props.onClick({ stopPropagation() {}, nativeEvent: {} }); });
async function say(m: M, text: string) {
  await press("rp-mic");
  await act(async () => m.stt.say(text, null));
}
const inside = (outer: string, id: string) => {
  let n: any = screen.getByTestId(id).parent;
  while (n && n.props?.testID !== outer) n = n.parent;
  return !!n;
};

describe("TASK-073 저장 실패가 대화를 막지 않음", () => {
  it("대화 생성 실패 → 시작 대사·턴 진행·피드백 표시까지, 이전 대화 ID를 쓰지 않음", async () => {
    const m = await begin((x) => { jest.spyOn(x.s.repos.conversations, "start").mockImplementation(boom); });
    expect(m.tts.spoken).toHaveLength(1);
    expect(L().conversationId).toBeNull();
    m.api.turn.mockResolvedValueOnce(reply("R1"));
    await say(m, "hello");
    expect(m.tts.spoken[1].text).toBe("R1");
    await act(async () => m.tts.finish());
    await press("rp-end");
    expect(m.nav.push).toHaveBeenCalledWith(`/lesson/${ID}/feedback`);
    await screen.unmount();
    m.api.feedback.mockResolvedValueOnce({ criteria: [], result: "retry", goodPoint: { quote: null, explanationKo: "좋아요" }, corrections: [], noCorrectionAlternative: { en: "Hi there.", explanationKo: "x" } });
    await renderWith(<FeedbackScreen lessonId={ID} />, m.s);
    expect(await screen.findByTestId("fb-result")).toBeTruthy();
    expect((await m.s.repos.progress.all())[ID].status).toBe("completed");
    expect(L().saveFailed).toBe(true);
  });
  it("발화·응답 저장 실패 → 재생 계속, 다시 시도 없음, 대화 내용이 로그에 없음", async () => {
    const m = await begin();
    jest.spyOn(m.s.repos.conversations, "addUtterance").mockImplementation(boom);
    m.api.turn.mockResolvedValue(reply("SECRET-REPLY"));
    await say(m, "SECRET-WORDS");
    expect(m.tts.spoken[1].text).toBe("SECRET-REPLY");
    expect(screen.queryByTestId("rp-retry")).toBeNull();
    expect(S().status).toBe("speaking");
    await act(async () => m.tts.finish());
    await say(m, "next");
    expect(S().turns).toBe(2);
    expect(warn).toHaveBeenCalled();
    expect(inspect(warn.mock.calls, { depth: 5 })).not.toMatch(/SECRET|disk full/);
  });
  it("API 오류 뒤 발화 저장도 실패 → 다시 시도로 이어짐", async () => {
    const m = await begin();
    jest.spyOn(m.s.repos.conversations, "addUtterance").mockImplementation(boom);
    m.api.turn.mockRejectedValueOnce(new TutorApiError("UPSTREAM_ERROR")).mockResolvedValueOnce(reply("R1"));
    await say(m, "hello");
    await press("rp-retry");
    expect(m.tts.spoken[1].text).toBe("R1");
  });
  it("끝내기 저장 실패 → 피드백으로 이동", async () => {
    const m = await begin();
    jest.spyOn(m.s.repos.conversations, "end").mockImplementation(boom);
    m.api.turn.mockResolvedValueOnce(reply("R1"));
    await say(m, "hello");
    await press("rp-end");
    expect(m.nav.push).toHaveBeenCalledWith(`/lesson/${ID}/feedback`);
  });
  it("마이크 확인이 예외를 던져도 시작됨", async () => {
    const m = await begin((x) => { x.stt.permission = boom as any; });
    expect(m.tts.spoken).toHaveLength(1);
    expect(S().status).toBe("idle");
  });
});

describe("TASK-074 긴 발화", () => {
  const long = "a".repeat(MAX_USER_TEXT + 1);
  it("앱과 프록시의 상한이 같음", () => expect(loadProxy().MAX_USER_TEXT).toBe(MAX_USER_TEXT));
  it("1001자 인식 → 전송 0회, 편집창에 전체 문장, 줄이면 전송 (edited·stt_raw, 1턴)", async () => {
    const m = await begin();
    m.api.turn.mockResolvedValueOnce(reply("R1"));
    await say(m, long);
    expect(m.api.turn).not.toHaveBeenCalled();
    expect(S()).toMatchObject({ status: "idle", turns: 0 });
    expect(S().lines).toHaveLength(1);
    const input = screen.getByTestId("rp-input");
    expect(input.props.value).toBe(long);
    expect(input.props.multiline).toBe(true);
    expect(input.props.maxLength).toBeUndefined();
    expect(screen.getByTestId("rp-too-long").props.children).toBe("문장이 길어요. 1000자까지 보낼 수 있어요 (지금 1001자)");
    expect(screen.getByTestId("rp-send").props.accessibilityState.disabled).toBe(true);
    const short = "b".repeat(MAX_USER_TEXT);
    await fireEvent.changeText(input, `  ${short} `); // 앞뒤 공백은 세지 않는다
    expect(screen.queryByTestId("rp-too-long")).toBeNull();
    await press("rp-send");
    expect(m.api.turn.mock.calls[0][0]).toMatchObject({ userText: short, turnIndex: 1 });
    expect(S().turns).toBe(1);
    const got = await m.s.repos.conversations.get(L().conversationId!);
    expect(got!.utterances[1]).toMatchObject({ text: short, inputMode: "edited", sttRaw: long });
  });
  it("1000자는 바로 전송, 취소하면 다시 말할 수 있음", async () => {
    const m = await begin();
    m.api.turn.mockResolvedValue(reply("R1"));
    await say(m, long);
    await press("rp-edit-cancel");
    expect(screen.queryByTestId("rp-input")).toBeNull();
    await say(m, "c".repeat(MAX_USER_TEXT));
    expect(m.api.turn).toHaveBeenCalledTimes(1);
  });
  it("텍스트 모드도 같은 제한", async () => {
    const m = await begin(async (x) => { await x.s.repos.settings.set("inputMode", "text"); });
    await fireEvent.changeText(screen.getByTestId("rp-input"), long);
    expect(screen.getByTestId("rp-too-long")).toBeTruthy();
    await press("rp-send");
    expect(m.api.turn).not.toHaveBeenCalled();
    expect(screen.getByTestId("rp-input").props.value).toBe(long);
  });
});

describe("TASK-075 발화 0개 종료", () => {
  it.each(["재생 중", "듣는 중", "대기 중"])("%s 끝내기 → 안내만, 계속하기 → 말할 수 있음", async (when) => {
    const m = await open();
    await press("rp-start");
    if (when !== "재생 중") await act(async () => m.tts.finish());
    if (when === "듣는 중") await press("rp-mic");
    await press("rp-end");
    expect(screen.getByTestId("rp-noturns")).toBeTruthy();
    expect(screen.queryByTestId("rp-mic")).toBeNull();
    expect(S().status).toBe("idle");
    expect(m.stt.listening).toBe(false);
    expect(m.nav.push).not.toHaveBeenCalled();
    expect(m.api.feedback).not.toHaveBeenCalled();
    await press("rp-noturns-continue");
    m.api.turn.mockResolvedValueOnce(reply("R1"));
    await say(m, "hello");
    expect(S().turns).toBe(1);
    await press("rp-end"); // 발화가 1개면 지금처럼 피드백
    expect(m.nav.push).toHaveBeenCalledWith(`/lesson/${ID}/feedback`);
  });
  it("고치는 중(발화 회수)에도 0개로 보고, 계속하면 고치던 문장이 남아 있음", async () => {
    const m = await begin();
    m.api.turn.mockReturnValueOnce(new Promise(() => {}));
    await say(m, "wrong words");
    await press("rp-edit");
    await press("rp-end");
    expect(screen.getByTestId("rp-noturns")).toBeTruthy();
    await press("rp-noturns-continue");
    expect(screen.getByTestId("rp-input").props.value).toBe("wrong words");
  });
  it("나가기 → 마무리: 완료 아님, 최근 대화 0건, 따라 하기 카드와 학습 시간은 저장", async () => {
    const m = await begin(async (x) => { x.s.now = () => 300_000; await x.s.repos.progress.markInProgress(ID); });
    useLessonSession.setState({ startedAtMs: 0 });
    L().setShadowResult(1, { score: 50, verdict: "retry", recognized: "x" });
    await press("rp-end");
    await press("rp-noturns-leave");
    expect(m.nav.push.mock.calls).toEqual([[`/lesson/${ID}/done`]]);
    expect(L().step).toBe("wrapup");
    await screen.unmount();
    await renderWith(<DoneScreen lessonId={ID} />, m.s);
    expect((await screen.findByTestId("done-incomplete")).props.children).toBe("AI 대화 피드백까지 마치면 이 레슨이 완료로 표시돼요.");
    expect(screen.queryByTestId("done-save-failed")).toBeNull();
    expect((await m.s.repos.progress.all())[ID].status).toBe("in_progress");
    expect(await m.s.repos.conversations.recent()).toEqual([]);
    expect(await m.s.repos.reviews.all()).toHaveLength(1);
    expect(await m.s.repos.study.totalSeconds()).toBe(300);
    expect(m.api.feedback).not.toHaveBeenCalled();
  });
  it("S09: 이력에 사용자 발화가 없으면 완료로 기록하지 않음", async () => {
    const m = await makeServices();
    await m.s.repos.settings.setLevel("INT");
    L().start(ID, 1);
    S().addLine({ speaker: "ai", text: "Good evening" });
    m.api.feedback.mockResolvedValueOnce({ criteria: [], result: "retry", goodPoint: { quote: null, explanationKo: "x" }, corrections: [], noCorrectionAlternative: null });
    await renderWith(<FeedbackScreen lessonId={ID} />, m.s);
    await screen.findByTestId("fb-result");
    expect(await m.s.repos.progress.all()).toEqual({});
  });
});

describe("TASK-076 힌트 요청", () => {
  it("요청 중 비활성·대기 표시, 두 번 눌러도 1회, 새 턴에서 다시 요청", async () => {
    const m = await begin();
    const h = deferred();
    m.api.hint.mockReturnValueOnce(h.p).mockResolvedValueOnce({ hints: [{ en: "Second hint." }] });
    // 다시 그리기 전에 연달아 누른 경우까지 본다
    await act(async () => {
      const b = screen.getByTestId("rp-hint");
      for (let i = 0; i < 2; i++) b.props.onClick({ stopPropagation() {}, nativeEvent: {} });
    });
    expect(screen.getByTestId("rp-hint-loading").props.children).toBe("힌트를 불러오는 중…");
    expect(screen.getByTestId("rp-hint").props.accessibilityState.disabled).toBe(true);
    await press("rp-hint");
    expect(m.api.hint).toHaveBeenCalledTimes(1);
    expect(S().hintsUsed).toBe(1);
    await act(async () => h.resolve({ hints: [{ en: "First hint." }] }));
    expect(screen.getByText("• First hint.")).toBeTruthy();
    expect(screen.queryByTestId("rp-hint-loading")).toBeNull();
    m.api.turn.mockResolvedValueOnce(reply("R1"));
    await say(m, "hello");
    expect(screen.queryByTestId("rp-hints")).toBeNull();
    await press("rp-hint");
    expect(screen.getByText("• Second hint.")).toBeTruthy();
    expect(S().hintsUsed).toBe(2);
  });
  it("늦은 실패도 대체 힌트를 띄우지 않고, 새 요청의 대기 표시를 지우지 않음", async () => {
    const m = await begin();
    const [a, b] = [deferred(), deferred()];
    m.api.hint.mockReturnValueOnce(a.p).mockReturnValueOnce(b.p);
    m.api.turn.mockResolvedValueOnce(reply("R1"));
    await tap("rp-hint");
    await say(m, "hello");
    expect(screen.queryByTestId("rp-hint-loading")).toBeNull();
    await tap("rp-hint");
    await act(async () => a.reject(new TutorApiError("UPSTREAM_TIMEOUT")));
    expect(screen.queryByTestId("rp-hints")).toBeNull();
    expect(screen.getByTestId("rp-hint-loading")).toBeTruthy();
    await act(async () => b.resolve({ hints: [{ en: "Fresh." }] }));
    expect(screen.getByText("• Fresh.")).toBeTruthy();
  });
  it("대화가 끝나면 대기 표시와 늦은 힌트를 버림", async () => {
    const m = await begin();
    m.api.turn.mockResolvedValueOnce(reply("R1"));
    await say(m, "hello");
    const h = deferred();
    m.api.hint.mockReturnValueOnce(h.p);
    await tap("rp-hint");
    await press("rp-end");
    expect(screen.queryByTestId("rp-hint-loading")).toBeNull();
    await act(async () => h.resolve({ hints: [{ en: "Late." }] }));
    expect(screen.queryByTestId("rp-hints")).toBeNull();
  });
});

describe("TASK-077 태블릿 안내 위치", () => {
  it("배너는 자막 끝, 힌트는 오른쪽 목표보다 앞 + 맨 위로 스크롤", async () => {
    setWindow(1180, 820);
    const spy = jest.spyOn((ScrollView as any).prototype, "scrollTo").mockImplementation(() => {});
    try {
      const m = await begin();
      await say(m, "");
      expect(inside("rp-transcript", "rp-empty")).toBe(true);
      m.api.turn.mockRejectedValueOnce(new TutorApiError("UPSTREAM_ERROR"));
      await say(m, "hello");
      expect(inside("rp-transcript", "rp-error-UPSTREAM_ERROR")).toBe(true);
      expect(inside("rp-transcript", "rp-retry")).toBe(true);
      m.api.hint.mockResolvedValueOnce({ hints: [{ en: "Try this." }] });
      spy.mockClear();
      await press("rp-hint");
      expect(spy).toHaveBeenCalledWith({ y: 0, animated: true });
      expect(inside("rp-side", "rp-hints")).toBe(true);
      expect(inside("rp-transcript", "rp-hints")).toBe(false);
      const order = JSON.stringify(screen.toJSON());
      expect(order.indexOf("rp-hints")).toBeGreaterThan(-1);
      expect(order.indexOf("rp-hints")).toBeLessThan(order.indexOf("내 목표"));
    } finally {
      spy.mockRestore();
    }
  });
  it("폰: 배너와 힌트 모두 자막 끝", async () => {
    const m = await begin();
    m.api.hint.mockResolvedValueOnce({ hints: [{ en: "Try this." }] });
    await say(m, "");
    await press("rp-hint");
    for (const id of ["rp-empty", "rp-hints"]) expect(inside("rp-transcript", id)).toBe(true);
  });
});
