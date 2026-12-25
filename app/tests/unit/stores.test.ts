// TASK-019 상태 전이 (허용 전이만, error→retry 시 자막 보존)
import { TRANSITIONS, useConversationSession } from "../../src/state/conversationSession";
import { useLessonSession } from "../../src/state/lessonSession";

beforeEach(() => {
  useConversationSession.getState().reset();
  useLessonSession.getState().reset();
});

describe("conversationSession", () => {
  const S = () => useConversationSession.getState();
  it("정상 턴: idle→speaking→idle→listening→sending→speaking→idle", () => {
    for (const to of ["speaking", "idle", "listening", "sending", "speaking", "idle"] as const) expect(S().transition(to)).toBe(true);
    expect(S().status).toBe("idle");
  });
  it("허용되지 않은 전이는 무시", () => {
    expect(S().transition("error")).toBe(false); // idle → error 불가
    S().transition("speaking");
    expect(S().transition("sending")).toBe(false);
    S().transition("ended");
    for (const to of Object.keys(TRANSITIONS) as (keyof typeof TRANSITIONS)[]) expect(S().transition(to)).toBe(false);
    expect(S().status).toBe("ended");
  });
  it("error → 재시도(sending) 시 자막 보존, 오류 지움", () => {
    S().addLine({ speaker: "ai", text: "Hello" });
    S().transition("sending");
    S().addLine({ speaker: "user", text: "Hi there" });
    S().fail({ code: "UPSTREAM_ERROR", message: "x", retryable: true });
    expect(S().status).toBe("error");
    expect(S().error!.code).toBe("UPSTREAM_ERROR");
    expect(S().transition("sending")).toBe(true);
    expect(S().error).toBeNull();
    expect(S().lines.map((l) => l.text)).toEqual(["Hello", "Hi there"]);
    expect(S().turns).toBe(1);
  });
  it("고치기: sending → idle, revokeLastUser 는 마지막 사용자 줄만 회수 (iter-02 TASK-055)", () => {
    S().addLine({ speaker: "ai", text: "Hello" });
    S().revokeLastUser(); // 마지막이 AI 줄이면 무시
    expect(S().lines).toHaveLength(1);
    S().transition("sending");
    S().addLine({ speaker: "user", text: "Hi" });
    S().setPending({ speaker: "user", text: "Hi" });
    expect(S().transition("idle")).toBe(true);
    S().revokeLastUser();
    expect(S()).toMatchObject({ turns: 0, pending: null });
    expect(S().lines.map((l) => l.text)).toEqual(["Hello"]);
  });
  it("힌트·되묻기 카운트", () => {
    S().useHint();
    S().useHint();
    S().noteClarification(true);
    S().noteClarification(true);
    expect(S().clarificationStreak).toBe(2);
    S().noteClarification(false);
    expect(S()).toMatchObject({ hintsUsed: 2, clarificationStreak: 0 });
  });
});

describe("lessonSession", () => {
  const L = () => useLessonSession.getState();
  it("따라 하기 최고 점수 유지, 속도 유지, 녹음 경로 세션 보관", () => {
    L().start("INT-TRV-01", 0.75, 1000);
    L().setShadowResult(0, { score: 70, verdict: "almost", recognized: "a" });
    L().setShadowResult(0, { score: 40, verdict: "retry", recognized: "b" });
    expect(L().shadowResults[0]).toMatchObject({ score: 40, bestScore: 70 });
    L().setStep("shadow");
    expect(L().rate).toBe(0.75);
    L().addRecording("file:///cache/recordings/a.wav");
    expect(L().recordingUris).toHaveLength(1);
    L().reset();
    expect(L()).toMatchObject({ lessonId: null, recordingUris: [], shadowResults: {} });
  });
});
