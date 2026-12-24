// TASK-041 S09 피드백
import "../helpers/window";
import React from "react";
import { act, fireEvent, screen } from "@testing-library/react-native";
import { FeedbackScreen } from "../../src/screens/FeedbackScreen";
import { makeServices, renderWith, resetStores } from "../helpers/services";
import { setWindow } from "../helpers/window";
import { useLessonSession } from "../../src/state/lessonSession";
import { useConversationSession } from "../../src/state/conversationSession";
import { TutorApiError } from "../../src/services/tutorApi";

beforeEach(() => { resetStores(); setWindow(390, 844); });

const corr = (i: number) => ({ original: `orig ${i}`, corrected: i === 0 ? "I want to change rooms." : `corrected ${i}`, natural: `natural ${i}`, meaningKo: `뜻 ${i}`, explanationKo: `설명 ${i}` });
const fb = (n: number, over = {}) => ({
  criteria: [{ id: "C1", met: true, quote: "Hi, I'm in room 512." }, { id: "C2", met: false, quote: null }, { id: "C3", met: true, quote: "I want change room." }, { id: "C4", met: true, quote: null }],
  result: "almost" as const,
  goodPoint: { quote: "Hi, I'm in room 512.", explanationKo: "방 번호를 분명하게 말했어요." },
  corrections: Array.from({ length: n }, (_, i) => corr(i)),
  noCorrectionAlternative: n ? null : { en: "Would it be possible to switch rooms?", explanationKo: "요청형" },
  ...over,
});

async function setup(level: "BEG" | "INT" | "ADV", response: any, koreanHelp?: boolean) {
  const m = await makeServices();
  await m.s.repos.settings.setLevel(level);
  if (koreanHelp !== undefined) await m.s.repos.settings.set("koreanHelp", koreanHelp);
  const cid = await m.s.repos.conversations.start("INT-TRV-01", level);
  useLessonSession.getState().start("INT-TRV-01", 1);
  useLessonSession.getState().setConversation(cid);
  useConversationSession.getState().addLine({ speaker: "ai", text: "Good evening" });
  useConversationSession.getState().addLine({ speaker: "user", text: "I want change room." });
  useConversationSession.getState().useHint();
  if (response instanceof Error) m.api.feedback.mockRejectedValueOnce(response);
  else m.api.feedback.mockResolvedValueOnce(response);
  await renderWith(<FeedbackScreen lessonId="INT-TRV-01" />, m.s);
  return { m, cid };
}

describe("S09 feedback", () => {
  it.each([0, 1, 3])("교정 %i개 렌더 + 저장 + 레슨 완료", async (n) => {
    const { m, cid } = await setup("INT", fb(n));
    expect(await screen.findByTestId("fb-result")).toBeTruthy();
    expect(screen.getByTestId("fb-result").props.children).toBe("거의 성공");
    expect(m.api.feedback.mock.calls[0][0]).toMatchObject({ hintsUsed: 1, level: "INT" });
    expect(m.api.feedback.mock.calls[0][0].history).toHaveLength(2);
    if (n === 0) {
      expect(screen.getByTestId("fb-no-corrections")).toBeTruthy();
      expect(screen.getByText("더 나은 표현: Would it be possible to switch rooms?")).toBeTruthy();
    } else {
      for (let i = 0; i < n; i++) expect(screen.getByTestId(`fb-corr-${i}`)).toBeTruthy();
      expect(screen.queryByTestId(`fb-corr-${n}`)).toBeNull();
    }
    expect(screen.getByTestId("fb-crit-C2").props.children[0].props.children).toMatch(/^✗ 미달성 · C2/);
    const got = await m.s.repos.conversations.get(cid);
    expect(got!.feedback!.corrections).toHaveLength(n);
    expect((await m.s.repos.progress.all())["INT-TRV-01"].status).toBe("completed");
  });
  it("ADV + koreanHelp off: 설명 숨김·'한국어로 설명' 버튼 노출 → 누르면 표시", async () => {
    await setup("ADV", fb(1));
    expect(await screen.findByTestId("fb-ko-0")).toBeTruthy();
    expect(screen.queryByTestId("fb-explain-0")).toBeNull();
    await fireEvent.press(screen.getByTestId("fb-ko-0"));
    expect(screen.getByTestId("fb-explain-0").props.children).toBe("설명: 설명 0");
  });
  it("INT 기본(koreanHelp on): 설명 표시", async () => {
    await setup("INT", fb(1));
    expect(await screen.findByTestId("fb-explain-0")).toBeTruthy();
  });
  it("다시 말해 보기 ≥80 성공, 점수 저장", async () => {
    const { m, cid } = await setup("INT", fb(1));
    await fireEvent.press(await screen.findByTestId("fb-say-0"));
    await act(async () => m.stt.say("I want to change rooms"));
    expect(screen.getByTestId("fb-say-result-0").props.children).toBe("성공 · 일치율 100%");
    expect((await m.s.repos.conversations.get(cid))!.corrections[0].retryBestScore).toBe(100);
    await fireEvent.press(screen.getByTestId("fb-say-0"));
    await act(async () => m.stt.say("I change"));
    expect(screen.getByTestId("fb-say-result-0").props.children).toMatch(/^다시 해 보기/);
  });
  it("실패 → 오류 문구 + 다시 시도", async () => {
    const { m } = await setup("INT", new TutorApiError("QUOTA_EXCEEDED"));
    expect(await screen.findByTestId("fb-error")).toBeTruthy();
    m.api.feedback.mockResolvedValueOnce(fb(1));
    await fireEvent.press(screen.getByTestId("fb-reload"));
    expect(await screen.findByTestId("fb-result")).toBeTruthy();
  });
  it("태블릿 2칸: 교정 목록 + 선택 상세, 마무리 이동", async () => {
    setWindow(1180, 820);
    const { m } = await setup("INT", fb(3));
    await fireEvent.press(await screen.findByTestId("fb-corr-item-2"));
    expect(screen.getByText("고친 문장: corrected 2")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("fb-next"));
    expect(m.nav.push).toHaveBeenCalledWith("/lesson/INT-TRV-01/done");
  });
});
