// tester (iter-01 5단계) 독립 컴포넌트 검증 — REQ-008/009/011/012/019, 30-design §6 계약(history ≤ 24)
import "../helpers/window";
import React from "react";
import { act, fireEvent, screen, cleanup } from "@testing-library/react-native";
import { RoleplayScreen } from "../../src/screens/RoleplayScreen";
import { FeedbackScreen } from "../../src/screens/FeedbackScreen";
import { makeServices, renderWith, resetStores } from "../helpers/services";
import { setWindow } from "../helpers/window";
import { useLessonSession } from "../../src/state/lessonSession";
import { useConversationSession } from "../../src/state/conversationSession";
import { TutorApiError } from "../../src/services/tutorApi";

beforeEach(() => { resetStores(); setWindow(390, 844); });

/** 30-design §6: "history 24개(12턴×2)" — 프록시 validate.ts MAX_HISTORY 와 같은 값 */
const CONTRACT_MAX_HISTORY = 24;
const reply = (text: string, extra = {}) => ({ reply: text, shouldEnd: false, clarification: false, sayThis: null, ...extra });

async function setup(level: "BEG" | "INT" | "ADV" = "INT", lessonId = "INT-TRV-01", online = true) {
  const m = await makeServices({ isOnline: async () => online });
  await m.s.repos.settings.setLevel(level);
  useLessonSession.getState().start(lessonId, 1);
  await renderWith(<RoleplayScreen lessonId={lessonId} />, m.s);
  await screen.findByTestId("rp-start");
  await act(async () => {});
  return m;
}
async function begin(m: any) {
  await fireEvent.press(screen.getByTestId("rp-start"));
  await act(async () => m.tts.finish());
}
async function voiceTurn(m: any, text: string) {
  await fireEvent.press(screen.getByTestId("rp-mic"));
  await act(async () => m.stt.say(text, null));
  await fireEvent.press(screen.getByTestId("rp-send-recognized"));
}

describe("TC-008 역할극 → 피드백 계약 (REQ-008, REQ-012, §6)", () => {
  it("TC-008-05 경계: 최대 12턴을 채운 대화의 피드백 요청 history가 계약 상한(24) 이내여야 한다", async () => {
    const m = await setup();
    m.api.turn.mockResolvedValue(reply("Sure."));
    await begin(m);
    for (let i = 1; i <= 12; i++) {
      await voiceTurn(m, `turn ${i}`);
      await act(async () => m.tts.finish());
    }
    expect(m.nav.push).toHaveBeenCalledWith("/lesson/INT-TRV-01/feedback");
    // 같은 세션으로 피드백 화면을 연다
    cleanup();
    m.api.feedback.mockResolvedValue({
      criteria: [], result: "retry", goodPoint: { quote: null, explanationKo: "x" }, corrections: [],
      noCorrectionAlternative: { en: "Thanks.", explanationKo: "y" },
    });
    await renderWith(<FeedbackScreen lessonId="INT-TRV-01" />, m.s);
    await act(async () => {});
    expect(m.api.feedback).toHaveBeenCalledTimes(1);
    const sent = m.api.feedback.mock.calls[0][0].history;
    // 실제: 시작 대사 1 + (사용자 12 + AI 12) = 25 → 프록시가 400 INVALID_REQUEST 로 거부 (proxy/tests/tester-contract.test.ts TC-P-04)
    expect(sent.length).toBeLessThanOrEqual(CONTRACT_MAX_HISTORY);
  });

  it("TC-008-06 정상: 턴 요청 history는 시작 대사부터 시간순, 12번째 턴도 24 이내", async () => {
    const m = await setup();
    m.api.turn.mockResolvedValue(reply("Okay."));
    await begin(m);
    for (let i = 1; i <= 12; i++) {
      await voiceTurn(m, `turn ${i}`);
      await act(async () => m.tts.finish());
    }
    const last = m.api.turn.mock.calls[11][0];
    expect(last.turnIndex).toBe(12);
    expect(last.history[0]).toEqual({ speaker: "ai", text: "Good evening, front desk. This is Sam speaking. How can I help you?" });
    expect(last.history.length).toBeLessThanOrEqual(CONTRACT_MAX_HISTORY);
  });
});

describe("TC-019 오류 처리 (REQ-019)", () => {
  it("TC-019-05 오류: 실패 → 다시 시도 성공 시 사용자 발화가 중복되지 않고, 재시도 요청 history에 실패 발화가 두 번 들어가지 않는다", async () => {
    const m = await setup();
    m.api.turn.mockRejectedValueOnce(new TutorApiError("UPSTREAM_ERROR")).mockResolvedValueOnce(reply("R1"));
    await begin(m);
    await voiceTurn(m, "I want change room");
    expect(screen.getByTestId("rp-error-UPSTREAM_ERROR")).toBeTruthy();
    expect(screen.getByTestId("rp-text-1").props.children).toBe("I want change room"); // 자막 보존
    await fireEvent.press(screen.getByTestId("rp-retry"));
    await act(async () => m.tts.finish());
    const lines = useConversationSession.getState().lines;
    expect(lines.map((l) => l.text)).toEqual(["Good evening, front desk. This is Sam speaking. How can I help you?", "I want change room", "R1"]);
    const second = m.api.turn.mock.calls[1][0];
    expect(second.userText).toBe("I want change room");
    expect(second.history.filter((h: any) => h.text === "I want change room")).toHaveLength(0);
    expect(useConversationSession.getState().turns).toBe(1);
  });
  it("TC-019-06 오류: QUOTA_EXCEEDED → PRD 문구 그대로, 다시 시도 버튼 없음", async () => {
    const m = await setup();
    m.api.turn.mockRejectedValueOnce(new TutorApiError("QUOTA_EXCEEDED"));
    await begin(m);
    await voiceTurn(m, "hello");
    expect(screen.getByText("오늘 AI 대화 한도에 도달했어요. 따라 하기·복습은 계속할 수 있어요")).toBeTruthy();
    expect(screen.queryByTestId("rp-retry")).toBeNull();
  });
  it("TC-019-07 오류: 네트워크 없음 → 대화 시작 버튼에 '인터넷 연결 필요', 시작해도 요청 없음", async () => {
    const m = await setup("INT", "INT-TRV-01", false);
    expect(screen.getAllByText("인터넷 연결 필요").length).toBeGreaterThanOrEqual(1);
    await fireEvent.press(screen.getByTestId("rp-start"));
    expect(m.tts.spoken).toHaveLength(0);
    expect(useConversationSession.getState().lines).toHaveLength(0);
  });
});

describe("TC-011 힌트 오프라인 대체 (REQ-011)", () => {
  it("TC-011-04 경계: 힌트 API 실패 시 BEG 레벨에서도 대체 힌트에 한국어 뜻이 있어야 한다 (PRD: 초급·중급이면 한국어 뜻)", async () => {
    const m = await setup("BEG", "BEG-DAY-01");
    m.api.hint.mockRejectedValue(new TutorApiError("UPSTREAM_TIMEOUT"));
    await begin(m);
    await fireEvent.press(screen.getByTestId("rp-hint"));
    await act(async () => {});
    expect(screen.getByTestId("rp-hint-offline")).toBeTruthy();
    const lesson = await m.s.content.getLesson("BEG-DAY-01");
    // 레슨 데이터의 targetExpressions[].ko 가 비어 있으면 대체 힌트에 한국어 뜻을 보일 방법이 없다
    expect(lesson.targetExpressions.filter((t) => !!t.ko).length).toBeGreaterThanOrEqual(2);
  });
});
