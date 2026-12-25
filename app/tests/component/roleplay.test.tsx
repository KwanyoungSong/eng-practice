// TASK-038 턴 루프 / TASK-039 텍스트·고치기·자막·힌트 / TASK-040 오류 처리
import "../helpers/window";
import React from "react";
import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { RoleplayScreen, ROLEPLAY_TIMING, unusedTargets } from "../../src/screens/RoleplayScreen";
import { makeServices, renderWith, resetStores } from "../helpers/services";
import { setWindow } from "../helpers/window";
import { useLessonSession } from "../../src/state/lessonSession";
import { useConversationSession } from "../../src/state/conversationSession";
import { TutorApiError } from "../../src/services/tutorApi";
import { BundledContentSource } from "../../src/content/source";
import { turnLatency } from "../../src/lib/latency";
import { ScrollView } from "react-native";

beforeEach(() => { resetStores(); setWindow(390, 844); });

const reply = (text: string, extra = {}) => ({ reply: text, shouldEnd: false, clarification: false, sayThis: null, ...extra });

async function setup(opts: { online?: boolean; level?: "BEG" | "INT" | "ADV"; lessonId?: string; input?: "voice" | "text" } = {}) {
  const m = await makeServices({ isOnline: async () => opts.online ?? true });
  await m.s.repos.settings.setLevel(opts.level ?? "INT");
  if (opts.input) await m.s.repos.settings.set("inputMode", opts.input);
  const id = opts.lessonId ?? "INT-TRV-01";
  useLessonSession.getState().start(id, 1);
  await renderWith(<RoleplayScreen lessonId={id} />, m.s);
  await screen.findByTestId("rp-start");
  await act(async () => {});
  return m;
}
async function begin(m: any) {
  await fireEvent.press(screen.getByTestId("rp-start"));
  await act(async () => m.tts.finish()); // 시작 대사 TTS 끝
}
async function voiceTurn(m: any, text: string) {
  await fireEvent.press(screen.getByTestId("rp-mic"));
  await act(async () => m.stt.say(text, null)); // 인식이 끝나면 자동 전송 (iter-02 ADR-011)
}
const S = () => useConversationSession.getState();

describe("S08 roleplay — TASK-038", () => {
  it("시작 대사 TTS + 자막 + 목표, 3턴 진행 후 utterance 7행", async () => {
    const m = await setup();
    m.api.turn.mockResolvedValueOnce(reply("R1")).mockResolvedValueOnce(reply("R2")).mockResolvedValueOnce(reply("R3"));
    expect(screen.getByTestId("rp-goal")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("rp-start"));
    expect(m.tts.spoken[0].text).toBe("Good evening, front desk. This is Sam speaking. How can I help you?");
    expect(screen.getByTestId("rp-text-0").props.children).toBe("Good evening, front desk. This is Sam speaking. How can I help you?");
    await act(async () => m.tts.finish());
    for (const t of ["one", "two", "three"]) {
      await voiceTurn(m, `user ${t}`);
      await act(async () => m.tts.finish());
    }
    expect(m.api.turn).toHaveBeenCalledTimes(3);
    expect(m.api.turn.mock.calls[2][0]).toMatchObject({ userText: "user three", turnIndex: 3, level: "INT" });
    expect(m.api.turn.mock.calls[2][0].history).toHaveLength(5);
    const cid = useLessonSession.getState().conversationId!;
    const got = await m.s.repos.conversations.get(cid);
    expect(got!.utterances).toHaveLength(7);
    expect(screen.getByTestId("rp-turn").props.children).toBe("턴 3/12");
  });
  it("빈 인식은 전송 안 함 → 다시 말해 주세요", async () => {
    const m = await setup();
    await begin(m);
    await fireEvent.press(screen.getByTestId("rp-mic"));
    await act(async () => m.stt.say("", null));
    expect(screen.getByTestId("rp-empty")).toBeTruthy();
    expect(m.api.turn).not.toHaveBeenCalled();
  });
  it("maxTurns 도달 시 종료 → 피드백 (end_reason max_turns)", async () => {
    const m = await setup();
    m.api.turn.mockResolvedValue(reply("ok"));
    await begin(m);
    for (let i = 1; i <= 12; i++) {
      await voiceTurn(m, `turn ${i}`);
      await act(async () => m.tts.finish());
    }
    expect(m.nav.push).toHaveBeenCalledWith("/lesson/INT-TRV-01/feedback");
    const got = await m.s.repos.conversations.get(useLessonSession.getState().conversationId!);
    expect(got!.conversation).toMatchObject({ endReason: "max_turns", turnCount: 12 });
    expect(m.api.turn.mock.calls[11][0].turnIndex).toBe(12);
  });
  it("shouldEnd → ai_end, 대화 끝내기 → user_end", async () => {
    const m = await setup();
    m.api.turn.mockResolvedValueOnce(reply("Bye!", { shouldEnd: true }));
    await begin(m);
    await voiceTurn(m, "thanks bye");
    await act(async () => m.tts.finish());
    let got = await m.s.repos.conversations.get(useLessonSession.getState().conversationId!);
    expect(got!.conversation.endReason).toBe("ai_end");
    resetStores();
    const m2 = await setup();
    await begin(m2);
    m2.api.turn.mockResolvedValueOnce(reply("ok"));
    await voiceTurn(m2, "hello"); // 발화 0개면 안내가 먼저 나온다 (iter-03 ADR-019)
    await fireEvent.press(screen.getByTestId("rp-end"));
    got = await m2.s.repos.conversations.get(useLessonSession.getState().conversationId!);
    expect(got!.conversation.endReason).toBe("user_end");
    expect(m2.nav.push).toHaveBeenCalledWith("/lesson/INT-TRV-01/feedback");
  });
  it("임계 시간(기본 3초) 넘으면 '생각 중'", async () => {
    expect(ROLEPLAY_TIMING.thinkingMs).toBe(3000);
    // 실제 대기 시간끼리 비교하지 않는다 (ISS-039)
    try {
      ROLEPLAY_TIMING.thinkingMs = 60000; // ① 임계 시간 전: 응답을 기다리는 중에도 없음
      const m = await setup();
      let resolve!: (v: any) => void;
      m.api.turn.mockImplementation(() => new Promise((r) => (resolve = r)));
      await begin(m);
      await voiceTurn(m, "hello"); // 자동 전송, 응답 대기 중
      expect(S().status).toBe("sending");
      expect(screen.queryByTestId("rp-thinking")).toBeNull();
      await act(async () => resolve(reply("hi")));
      await act(async () => m.tts.finish());
      ROLEPLAY_TIMING.thinkingMs = 20; // ② 임계 시간 뒤: 나타나고, 응답이 오면 사라짐
      await voiceTurn(m, "again");
      expect(await screen.findByTestId("rp-thinking")).toBeTruthy();
      await act(async () => resolve(reply("hi")));
      expect(screen.queryByTestId("rp-thinking")).toBeNull();
    } finally {
      ROLEPLAY_TIMING.thinkingMs = 3000;
    }
  });
});

describe("S08 roleplay — TASK-039", () => {
  it("고친 문장이 전송됨 (input_mode=edited, stt_raw 보존)", async () => {
    const m = await setup();
    m.api.turn.mockReturnValueOnce(new Promise(() => {})).mockResolvedValueOnce(reply("Sure."));
    await begin(m);
    await voiceTurn(m, "I want change room"); // 전송 중
    await fireEvent.press(screen.getByTestId("rp-edit"));
    await fireEvent.changeText(screen.getByTestId("rp-input"), "I want to change rooms");
    await fireEvent.press(screen.getByTestId("rp-send"));
    expect(m.api.turn.mock.calls[1][0].userText).toBe("I want to change rooms");
    const got = await m.s.repos.conversations.get(useLessonSession.getState().conversationId!);
    expect(got!.utterances[1]).toMatchObject({ text: "I want to change rooms", inputMode: "edited", sttRaw: "I want change room" });
  });
  it("텍스트 입력 모드로 대화", async () => {
    const m = await setup({ input: "text" });
    m.api.turn.mockResolvedValueOnce(reply("Sure."));
    await begin(m);
    await fireEvent.changeText(screen.getByTestId("rp-input"), "Hello there");
    await fireEvent.press(screen.getByTestId("rp-send"));
    const got = await m.s.repos.conversations.get(useLessonSession.getState().conversationId!);
    expect(got!.utterances[1]).toMatchObject({ inputMode: "text" });
  });
  it("AI 자막 끄기 → 음성만, '자막 보기'로 다시 보기", async () => {
    const m = await setup();
    await begin(m);
    await fireEvent.press(screen.getByTestId("rp-subs"));
    expect(screen.queryByTestId("rp-text-0")).toBeNull();
    await fireEvent.press(screen.getByTestId("rp-reveal-0"));
    expect(screen.getByTestId("rp-text-0")).toBeTruthy();
  });
  it("힌트 사용 수 증가, 힌트 실패 시 targetExpressions 표시", async () => {
    const m = await setup();
    m.api.hint.mockResolvedValueOnce({ hints: [{ en: "Would it be possible to switch rooms?", ko: "방을 바꿀 수 있을까요?" }] });
    m.api.hint.mockRejectedValueOnce(new TutorApiError("NETWORK_OFFLINE"));
    m.api.turn.mockResolvedValueOnce(reply("ok"));
    await begin(m);
    await fireEvent.press(screen.getByTestId("rp-hint"));
    expect(screen.getByText("• Would it be possible to switch rooms? — 방을 바꿀 수 있을까요?")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("rp-hint"));
    expect(screen.getByTestId("rp-hint-offline")).toBeTruthy();
    expect(screen.getByText("• There's a problem with my room. — 방에 문제가 있어요.")).toBeTruthy();
    expect(S().hintsUsed).toBe(2);
    await voiceTurn(m, "hello"); // 발화 0개면 안내가 먼저 나온다 (iter-03 ADR-019)
    await fireEvent.press(screen.getByTestId("rp-end"));
    const got = await m.s.repos.conversations.get(useLessonSession.getState().conversationId!);
    expect(got!.conversation.hintsUsed).toBe(2);
  });
  it("unusedTargets: 이미 쓴 목표 표현 제외", async () => {
    const lesson = await new BundledContentSource().getLesson("INT-TRV-01");
    const r = unusedTargets(lesson, [{ speaker: "user", text: "Hi. There's a problem with my room!" }]);
    expect(r.map((t) => t.en)).toEqual(["The air conditioner isn't working.", "Would it be possible to switch rooms?"]);
  });
  it("태블릿 2칸: 목표 체크리스트", async () => {
    setWindow(1180, 820);
    await setup();
    expect(screen.getByTestId("layout-tablet")).toBeTruthy();
    expect(screen.getByText("1. 방 번호를 말하고")).toBeTruthy();
  });
  it("BEG: sayThis 표시", async () => {
    const m = await setup({ level: "BEG", lessonId: "BEG-DAY-01" });
    m.api.turn.mockResolvedValueOnce(reply("Sure. Small or large?", { sayThis: "Can I get a small latte, please?" }));
    await begin(m);
    await voiceTurn(m, "라떼 주세요");
    expect(screen.getByTestId("rp-saythis").props.children).toBe("이렇게 말해 보세요: Can I get a small latte, please?");
  });
});

describe("S08 roleplay — TASK-040", () => {
  it.each([
    ["UPSTREAM_ERROR", true, "AI 응답에 실패했어요"],
    ["UPSTREAM_TIMEOUT", true, "AI 응답이 늦어요"],
    ["RATE_LIMITED", true, "잠시 후 다시 시도해 주세요"],
    ["QUOTA_EXCEEDED", false, "오늘 AI 대화 한도에 도달했어요. 따라 하기·복습은 계속할 수 있어요"],
    ["NETWORK_OFFLINE", true, "인터넷 연결 필요"],
    ["UNAUTHORIZED", false, "앱 설정 오류(토큰)"],
  ] as const)("%s: 문구·다시 시도 버튼(%s), 자막 보존", async (code, retry, msg) => {
    const m = await setup();
    m.api.turn.mockRejectedValueOnce(new TutorApiError(code)).mockResolvedValueOnce(reply("Recovered."));
    await begin(m);
    await voiceTurn(m, "I want change room");
    expect(screen.getByTestId(`rp-error-${code}`)).toBeTruthy();
    expect(screen.getByText(msg)).toBeTruthy();
    expect(screen.getByTestId("rp-text-1").props.children).toBe("I want change room");
    if (!retry) return expect(screen.queryByTestId("rp-retry")).toBeNull();
    await fireEvent.press(screen.getByTestId("rp-retry"));
    expect(m.api.turn).toHaveBeenCalledTimes(2);
    expect(m.api.turn.mock.calls[1][0]).toMatchObject({ userText: "I want change room", turnIndex: 1 });
    expect(m.api.turn.mock.calls[1][0].history).toHaveLength(1);
    expect(screen.getByTestId("rp-text-0")).toBeTruthy();
    expect(screen.getByTestId("rp-text-2").props.children).toBe("Recovered.");
    const got = await m.s.repos.conversations.get(useLessonSession.getState().conversationId!);
    expect(got!.utterances.map((u) => u.text)).toEqual([expect.any(String), "I want change room", "Recovered."]);
  });
  it("PAYLOAD_TOO_LARGE → 대화 종료 → 피드백", async () => {
    const m = await setup();
    m.api.turn.mockRejectedValueOnce(new TutorApiError("PAYLOAD_TOO_LARGE"));
    await begin(m);
    await voiceTurn(m, "x");
    expect(m.nav.push).toHaveBeenCalledWith("/lesson/INT-TRV-01/feedback");
  });
  it("오프라인이면 시작 버튼 비활성 + 인터넷 연결 필요", async () => {
    const m = await setup({ online: false });
    expect(screen.getByTestId("rp-start").props.accessibilityState.disabled).toBe(true);
    expect(screen.getByTestId("rp-offline")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("rp-start"));
    expect(m.tts.spoken).toHaveLength(0);
  });
  it("clarification 2연속 → 텍스트 권유", async () => {
    const m = await setup();
    m.api.turn.mockResolvedValue(reply("Sorry, could you say that again?", { clarification: true }));
    await begin(m);
    await voiceTurn(m, "mumble");
    await act(async () => m.tts.finish());
    expect(screen.queryByTestId("rp-text-suggest")).toBeNull();
    await voiceTurn(m, "mumble again");
    await act(async () => m.tts.finish());
    expect(screen.getByTestId("rp-text-suggest")).toBeTruthy();
  });
  it("권한 거부 → S15 '텍스트로 계속' → 텍스트 입력", async () => {
    const m = await makeServices();
    m.stt.perm = "denied";
    await m.s.repos.settings.setLevel("INT");
    useLessonSession.getState().start("INT-TRV-01", 1);
    await renderWith(<RoleplayScreen lessonId="INT-TRV-01" />, m.s);
    await fireEvent.press(await screen.findByTestId("rp-start"));
    expect(screen.getByTestId("mic-modal-PERMISSION_DENIED")).toBeTruthy();
    await fireEvent.press(screen.getByText("텍스트로 계속"));
    expect(screen.getByTestId("rp-input")).toBeTruthy();
    expect(screen.queryByTestId("rp-mic")).toBeNull();
  });
});

describe("S08 — TASK-054·055 턴 루프 (iter-02 §8.2)", () => {
  const cidNow = () => useLessonSession.getState().conversationId!;
  const texts = async (m: any) => (await m.s.repos.conversations.get(cidNow()))!.utterances.map((u: any) => u.text);
  const wait = (ms: number) => act(() => new Promise((r) => setTimeout(r, ms)));
  const deferred = () => { let resolve!: (v: any) => void; const p = new Promise((r) => (resolve = r)); return { p, resolve }; };

  it("역할극 TTS 속도 = 레슨 속도 (시작 대사·응답 모두), 화면을 연 뒤 바꿔도 반영", async () => {
    const m = await setup();
    useLessonSession.getState().setRate(0.75);
    m.api.turn.mockResolvedValueOnce(reply("R1"));
    await begin(m);
    await voiceTurn(m, "hello");
    expect(m.tts.spoken.map((x: any) => [x.text, x.rate])).toEqual([[expect.stringContaining("front desk"), 0.75], ["R1", 0.75]]);
  });
  it("인식 → 탭 없이 요청 1회, 말한 뒤 무음 3초 옵션, 듣는 중 버튼은 '다 말했어요'", async () => {
    const m = await setup();
    m.api.turn.mockResolvedValueOnce(reply("R1"));
    await begin(m);
    await fireEvent.press(screen.getByTestId("rp-mic"));
    expect(m.stt.options).toMatchObject({ endSilenceMs: 3000 });
    expect(screen.getByText("다 말했어요")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("rp-mic"));
    expect(m.stt.listening).toBe(false); // stop 호출
    await act(async () => m.stt.say("hello", null));
    expect(m.api.turn).toHaveBeenCalledTimes(1);
  });
  it("응답이 먼저 와도 고치기 창이 지나기 전에는 재생·저장하지 않음", async () => {
    const m = await setup();
    ROLEPLAY_TIMING.editHoldMs = 300;
    m.api.turn.mockResolvedValueOnce(reply("R1"));
    await begin(m);
    await voiceTurn(m, "hello");
    expect(m.api.turn).toHaveBeenCalledTimes(1); // 요청은 즉시
    await wait(100);
    expect(m.tts.spoken).toHaveLength(1);
    expect(screen.getByTestId("rp-edit")).toBeTruthy();
    expect(await texts(m)).toHaveLength(1);
    await wait(300);
    expect(m.tts.spoken[1].text).toBe("R1");
    expect(screen.queryByTestId("rp-edit")).toBeNull();
    expect((await texts(m)).slice(1)).toEqual(["hello", "R1"]);
  });
  it("고치기: 첫 응답 무시, turnIndex 그대로, DB에는 고친 문장만", async () => {
    const m = await setup();
    const first = deferred();
    m.api.turn.mockReturnValueOnce(first.p).mockResolvedValueOnce(reply("R2"));
    await begin(m);
    await voiceTurn(m, "I want change room");
    await fireEvent.press(screen.getByTestId("rp-edit"));
    expect(S()).toMatchObject({ status: "idle", turns: 0 });
    expect(screen.getByTestId("rp-input").props.value).toBe("I want change room");
    await act(async () => first.resolve(reply("STALE", { sayThis: "x" })));
    expect(S().lines).toHaveLength(1);
    expect(m.tts.spoken).toHaveLength(1);
    await fireEvent.changeText(screen.getByTestId("rp-input"), "I want to change rooms");
    await fireEvent.press(screen.getByTestId("rp-send"));
    expect(m.api.turn.mock.calls.map((c: any) => c[0].turnIndex)).toEqual([1, 1]);
    expect(m.api.turn.mock.calls[1][0].history).toHaveLength(1);
    expect((await texts(m)).slice(1)).toEqual(["I want to change rooms", "R2"]);
  });
  it("고치기 취소 → 줄·턴 수 복구, 다시 말할 수 있음", async () => {
    const m = await setup();
    m.api.turn.mockReturnValueOnce(new Promise(() => {}));
    await begin(m);
    await voiceTurn(m, "wrong words");
    await fireEvent.press(screen.getByTestId("rp-edit"));
    await fireEvent.press(screen.getByTestId("rp-edit-cancel"));
    expect(S()).toMatchObject({ status: "idle", turns: 0, pending: null });
    expect(S().lines).toHaveLength(1);
    expect(screen.queryByTestId("rp-input")).toBeNull();
    await fireEvent.press(screen.getByTestId("rp-mic"));
    expect(S().status).toBe("listening");
  });
  it("전송 중 끝내기 → 사용자 발화 저장, 늦은 응답은 버림", async () => {
    const m = await setup();
    const first = deferred();
    m.api.turn.mockReturnValueOnce(first.p);
    await begin(m);
    await voiceTurn(m, "I have to go");
    await fireEvent.press(screen.getByTestId("rp-end"));
    await act(async () => first.resolve(reply("LATE")));
    expect((await texts(m)).slice(1)).toEqual(["I have to go"]);
    expect((await m.s.repos.conversations.get(cidNow()))!.conversation).toMatchObject({ endReason: "user_end", turnCount: 1 });
    expect(m.tts.spoken).toHaveLength(1);
    expect(m.nav.push).toHaveBeenCalledTimes(1);
  });
  it("오류면 고치기 창을 기다리지 않고 바로 오류, 고치기 숨김, 재시도해도 발화 1번만 저장", async () => {
    const m = await setup();
    ROLEPLAY_TIMING.editHoldMs = 60_000;
    m.api.turn.mockRejectedValueOnce(new TutorApiError("UPSTREAM_ERROR")).mockResolvedValueOnce(reply("R1"));
    await begin(m);
    await voiceTurn(m, "hello");
    expect(screen.getByTestId("rp-error-UPSTREAM_ERROR")).toBeTruthy();
    expect(screen.queryByTestId("rp-edit")).toBeNull();
    await fireEvent.press(screen.getByTestId("rp-retry"));
    expect((await texts(m)).slice(1)).toEqual(["hello", "R1"]);
  });
  it("듣는 중 화면을 나가면 cancel, 아무것도 전송·재생하지 않음", async () => {
    const m = await setup();
    await begin(m);
    await fireEvent.press(screen.getByTestId("rp-mic"));
    await screen.unmount();
    expect(m.stt.cancelled).toBe(1);
    expect(m.api.turn).not.toHaveBeenCalled();
  });
  it("지연 계측: 음성 턴만 1건, 텍스트·고친 발화는 재지 않음", async () => {
    const m = await setup();
    const n0 = turnLatency.samples.length;
    m.api.turn.mockResolvedValue(reply("ok"));
    await begin(m);
    await voiceTurn(m, "voice turn");
    await act(async () => m.tts.finish());
    expect(turnLatency.samples.length).toBe(n0 + 1);
    await fireEvent.press(screen.getByTestId("rp-toggle-input"));
    await fireEvent.changeText(screen.getByTestId("rp-input"), "typed");
    await fireEvent.press(screen.getByTestId("rp-send"));
    expect(m.api.turn).toHaveBeenCalledTimes(2);
    expect(turnLatency.samples.length).toBe(n0 + 1);
  });
});

describe("S08 — TASK-056 레이아웃 (ISS-011)", () => {
  const inside = (outer: string, id: string) => {
    let n: any = screen.getByTestId(id).parent;
    while (n && n.props?.testID !== outer) n = n.parent;
    return !!n;
  };
  it.each([["폰", 390, 844], ["태블릿", 1180, 820]] as const)("%s: 컨트롤은 자막 스크롤 바깥, 모든 스크롤이 탭 한 번에 반응", async (_n, w, h) => {
    setWindow(w, h);
    const m = await setup({ input: "text" });
    await begin(m);
    for (const id of ["rp-send", "rp-input"]) {
      expect(inside("rp-controls", id)).toBe(true);
      expect(inside("rp-transcript", id)).toBe(false);
      expect(inside("keyboard-safe", id)).toBe(true);
    }
    expect(inside("rp-transcript", "rp-line-0")).toBe(true);
    const scrolls = screen.container.queryAll((n: any) => n.type === "RCTScrollView");
    expect(scrolls.length).toBeGreaterThanOrEqual(3);
    for (const x of scrolls) expect(x.props.keyboardShouldPersistTaps).toBe("handled");
  });
  it("줄이 늘면 scrollToEnd, '자막 보기'는 스크롤하지 않음", async () => {
    const spy = jest.spyOn((ScrollView as any).prototype ?? {}, "scrollToEnd").mockImplementation(() => {});
    const m = await setup();
    m.api.turn.mockResolvedValue(reply("ok"));
    await begin(m);
    spy.mockClear();
    await voiceTurn(m, "hello");
    expect(spy).toHaveBeenCalledWith({ animated: true });
    await act(async () => m.tts.finish());
    await fireEvent.press(screen.getByTestId("rp-subs"));
    spy.mockClear();
    await fireEvent.press(screen.getByTestId("rp-reveal-0"));
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
  it("폰: 입력창 포커스·첫 발화에 목표가 접히고, 다시 펼 수 있음", async () => {
    const m = await setup({ input: "text" });
    m.api.turn.mockResolvedValue(reply("ok"));
    await begin(m);
    await fireEvent(screen.getByTestId("rp-input"), "focus");
    expect(screen.queryByTestId("rp-goal")).toBeNull();
    await fireEvent.press(screen.getByTestId("rp-goal-toggle"));
    expect(screen.getByTestId("rp-goal")).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId("rp-input"), "Hi");
    await fireEvent.press(screen.getByTestId("rp-send"));
    expect(screen.queryByTestId("rp-goal")).toBeNull();
  });
});
