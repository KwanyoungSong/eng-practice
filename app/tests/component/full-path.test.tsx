// TASK-067 통합: 역할극 12턴 → 피드백 → 마무리 → 다음 날 복습 (목 API, 실제 요청 본문은 TutorApiClient 로 만든다)
import "../helpers/window";
import React from "react";
import { act, fireEvent, screen } from "@testing-library/react-native";
import { RoleplayScreen } from "../../src/screens/RoleplayScreen";
import { FeedbackScreen } from "../../src/screens/FeedbackScreen";
import { DoneScreen } from "../../src/screens/DoneScreen";
import { ReviewScreen } from "../../src/screens/ReviewScreen";
import { TutorApiClient } from "../../src/services/tutorApi";
import { makeServices, renderWith, resetStores } from "../helpers/services";
import { setWindow } from "../helpers/window";
import { useLessonSession } from "../../src/state/lessonSession";

beforeEach(() => { resetStores(); setWindow(390, 844); });

it("12턴 대화가 끝까지 이어지고 교정이 복습 카드가 된다", async () => {
  const sent: { path: string; body: any }[] = [];
  const fetchFn = async (url: string, init?: RequestInit) => {
    const path = new URL(url).pathname;
    const body = JSON.parse(String(init!.body));
    sent.push({ path, body });
    const out = path === "/v1/feedback"
      ? {
          criteria: ["C1", "C2", "C3", "C4"].map((id) => ({ id, met: true, quote: null })), result: "success",
          goodPoint: { quote: "I want change room 1", explanationKo: "좋아요" },
          corrections: [{ original: "I want change room 1", corrected: "I want to change rooms.", natural: "Could I switch rooms?", meaningKo: "방을 바꾸고 싶어요.", explanationKo: "to 필요" }],
          noCorrectionAlternative: null,
        }
      : { reply: `Reply ${body.turnIndex}.`, shouldEnd: body.turnIndex >= 12, clarification: false, sayThis: null };
    return { ok: true, status: 200, headers: { get: () => null }, json: async () => out } as unknown as Response;
  };
  let today = "2026-12-24";
  const m = await makeServices({ today: () => today, api: new TutorApiClient({ baseUrl: "https://proxy.test", appToken: "t", fetchFn, isOnline: async () => true }) });
  await m.s.repos.settings.setLevel("INT");
  useLessonSession.getState().start("INT-TRV-01", 1);

  await renderWith(<RoleplayScreen lessonId="INT-TRV-01" />, m.s);
  await fireEvent.press(await screen.findByTestId("rp-start"));
  await act(async () => m.tts.finish());
  for (let i = 1; i <= 12; i++) {
    await fireEvent.press(screen.getByTestId("rp-mic"));
    await act(async () => m.stt.say(`I want change room ${i}`, null));
    await act(async () => m.tts.finish());
  }
  expect(sent.map((x) => x.path)).toEqual(Array(12).fill("/v1/chat/turn"));
  expect(sent.map((x) => x.body.turnIndex)).toEqual(Array.from({ length: 12 }, (_, i) => i + 1));
  expect(m.nav.push).toHaveBeenLastCalledWith("/lesson/INT-TRV-01/feedback");
  await screen.unmount();

  await renderWith(<FeedbackScreen lessonId="INT-TRV-01" />, m.s);
  expect(await screen.findByTestId("fb-corr-0")).toBeTruthy();
  const fb = sent[12];
  expect(fb.path).toBe("/v1/feedback");
  expect(fb.body.history).toHaveLength(25);
  expect(fb.body.targetExpressions).toHaveLength(5);
  expect((await m.s.repos.progress.all())["INT-TRV-01"].status).toBe("completed");
  await fireEvent.press(screen.getByTestId("fb-next"));
  expect(m.nav.push).toHaveBeenLastCalledWith("/lesson/INT-TRV-01/done");
  await screen.unmount();

  await renderWith(<DoneScreen lessonId="INT-TRV-01" />, m.s);
  expect((await screen.findByTestId("done-cards")).props.children).toBe("새 복습 카드 1개");
  await fireEvent.press(screen.getByTestId("done-home"));
  await screen.unmount();

  expect(await m.s.repos.reviews.due(today)).toHaveLength(0);
  today = "2026-12-25";
  await renderWith(<ReviewScreen />, m.s);
  expect((await screen.findByTestId("review-front")).props.children).toBe("방을 바꾸고 싶어요.");
  await act(async () => {});
  await fireEvent.press(screen.getByTestId("review-speak"));
  await act(async () => m.stt.say("I want to change rooms"));
  expect(screen.getByTestId("review-next-date").props.children).toBe("다음 복습일: 2026-12-28");
});
