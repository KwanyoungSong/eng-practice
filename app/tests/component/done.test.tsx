// TASK-042 S16 마무리
import React from "react";
import { screen, fireEvent } from "@testing-library/react-native";
import { DoneScreen } from "../../src/screens/DoneScreen";
import { makeServices, renderWith, resetStores } from "../helpers/services";
import { useLessonSession } from "../../src/state/lessonSession";

beforeEach(resetStores);

describe("S16 done", () => {
  it("교정 2개 + 재시도 문장 1개 → 카드 3장(중복 제외), next=내일, 학습 시간(백그라운드 제외), 녹음 삭제", async () => {
    const m = await makeServices({ now: () => 600_000 });
    await m.s.repos.settings.setLevel("INT");
    const L = useLessonSession.getState();
    L.start("INT-TRV-01", 1, 0);
    L.pause(100_000);
    L.resume(220_000); // 120초 백그라운드
    L.setShadowResult(1, { score: 50, verdict: "retry", recognized: "x" });
    L.setShadowResult(2, { score: 90, verdict: "pass", recognized: "y" });
    L.setShadowResult(4, { score: 70, verdict: "almost", recognized: "z" });
    L.setShadowResult(4, { score: 95, verdict: "pass", recognized: "z2" }); // 최종 판정 pass → 카드 아님
    L.setFeedback({
      result: "almost", criteria: [], goodPoint: { quote: "", explanationKo: "" }, noCorrectionAlternative: null,
      corrections: [
        { original: "a", corrected: "I want to change rooms.", natural: "Would it be possible to switch rooms?", meaningKo: "방을 바꾸고 싶어요.", explanationKo: "e" },
        { original: "b", corrected: "The air conditioner isn't working.", natural: "n", meaningKo: "에어컨이 안 돼요.", explanationKo: "e" },
      ],
    });
    await renderWith(<DoneScreen lessonId="INT-TRV-01" />, m.s);
    // 교정 2 (그중 하나는 따라 하기 #2 문장과 같은 문장 → 중복 제외) + 따라 하기 retry 1
    expect((await screen.findByTestId("done-cards")).props.children).toBe("새 복습 카드 2개");
    const cards = await m.s.repos.reviews.all();
    expect(cards.map((c) => c.backEn).sort()).toEqual(["I want to change rooms.", "The air conditioner isn't working."]);
    expect(cards.every((c) => c.nextReviewDate === "2026-12-25")).toBe(true);
    expect(cards.find((c) => c.sourceType === "correction" && c.backEn.startsWith("I want"))!.frontKo).toBe("방을 바꾸고 싶어요.");
    expect(screen.getByTestId("done-next").props.children).toBe("다음 복습일: 2026-12-25");
    expect(await m.s.repos.study.totalSeconds()).toBe(480);
    expect(m.recordings.clear).toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId("done-home"));
    expect(m.nav.replace).toHaveBeenCalledWith("/");
    expect(useLessonSession.getState().lessonId).toBeNull();
  });
  it("교정 2개 + 다른 재시도 문장 1개 → 카드 3장", async () => {
    const m = await makeServices();
    await m.s.repos.settings.setLevel("INT");
    const L = useLessonSession.getState();
    L.start("INT-TRV-01", 1);
    L.setShadowResult(6, { score: 40, verdict: "retry", recognized: "x" });
    L.setFeedback({
      result: "retry", criteria: [], goodPoint: { quote: "", explanationKo: "" }, noCorrectionAlternative: null,
      corrections: [
        { original: "a", corrected: "I want to change rooms.", natural: "n", meaningKo: "m1", explanationKo: "e" },
        { original: "b", corrected: "It doesn't work.", natural: "n", meaningKo: "m2", explanationKo: "e" },
      ],
    });
    await renderWith(<DoneScreen lessonId="INT-TRV-01" />, m.s);
    expect((await screen.findByTestId("done-cards")).props.children).toBe("새 복습 카드 3개");
    // 같은 레슨을 다시 끝내도 중복 생성 없음
    resetStores();
    expect((await m.s.repos.reviews.all())).toHaveLength(3);
  });
});

describe("S16 — iter-02 TASK-066 재진입", () => {
  it("두 번 열어도 학습 시간·카드는 1회, 두 번째에도 같은 요약", async () => {
    const m = await makeServices({ now: () => 600_000 });
    const L = useLessonSession.getState();
    L.start("INT-TRV-01", 1, 0);
    L.setShadowResult(1, { score: 50, verdict: "retry", recognized: "x" });
    for (let i = 0; i < 2; i++) {
      await renderWith(<DoneScreen lessonId="INT-TRV-01" />, m.s);
      expect((await screen.findByTestId("done-cards")).props.children).toBe("새 복습 카드 1개");
      expect(screen.getByTestId("done-time").props.children).toBe("학습 시간 약 10분");
      await screen.unmount();
    }
    expect(await m.s.repos.study.totalSeconds()).toBe(600);
    expect(await m.s.repos.reviews.all()).toHaveLength(1);
  });
  it("새 레슨을 시작하면 다시 기록됨", async () => {
    const m = await makeServices({ now: () => 60_000 });
    for (const id of ["INT-TRV-01", "INT-DAY-01"]) {
      useLessonSession.getState().start(id, 1, 0);
      await renderWith(<DoneScreen lessonId={id} />, m.s);
      await screen.findByTestId("done-time");
      await screen.unmount();
    }
    expect(await m.s.repos.study.totalSeconds()).toBe(120);
  });
});
