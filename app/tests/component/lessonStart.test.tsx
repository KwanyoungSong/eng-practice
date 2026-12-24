// TASK-035 S05 루틴
import "../helpers/window";
import React from "react";
import { fireEvent, screen } from "@testing-library/react-native";
import { LessonStartScreen } from "../../src/screens/LessonStartScreen";
import { makeServices, renderWith, resetStores } from "../helpers/services";
import { setWindow } from "../helpers/window";
import { useLessonSession } from "../../src/state/lessonSession";
import { routeForStep } from "../../src/lib/lessonFlow";

beforeEach(() => { resetStores(); setWindow(390, 844); });

describe("S05 lesson start", () => {
  it.each([
    ["BEG", [2, 3, 4, 3, 2, 1]],
    ["INT", [2, 2, 3, 5, 2, 1]],
    ["ADV", [2, 2, 1, 7, 2, 1]],
  ] as const)("%s 레벨별 분 표시 + whyKo 6개", async (lv, mins) => {
    const m = await makeServices();
    await m.s.repos.settings.setLevel(lv);
    await renderWith(<LessonStartScreen lessonId="INT-TRV-01" />, m.s);
    await screen.findByTestId("lesson-start");
    const ids = ["review", "listen", "shadow", "roleplay", "feedback", "wrapup"];
    ids.forEach((id, i) => {
      expect(screen.getByText(new RegExp(`^${i + 1}\\. .* · ${mins[i]}분$`))).toBeTruthy();
      expect(screen.getByTestId(`why-${id}`)).toBeTruthy();
    });
  });
  it("복습 0개면 review 건너뜀 → 시작 시 listen 부터, 세션 시작·진행 중 기록", async () => {
    const m = await makeServices();
    await m.s.repos.settings.setLevel("BEG");
    await renderWith(<LessonStartScreen lessonId="BEG-DAY-01" />, m.s);
    expect(await screen.findByTestId("skipped-review")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("lesson-start"));
    expect(m.nav.push).toHaveBeenCalledWith("/lesson/BEG-DAY-01/listen");
    expect(useLessonSession.getState()).toMatchObject({ lessonId: "BEG-DAY-01", rate: 0.75, step: "listen" });
    expect((await m.s.repos.progress.all())["BEG-DAY-01"].status).toBe("in_progress");
  });
  it("복습 카드가 있으면 review 부터 (S10 → 듣기)", async () => {
    const m = await makeServices({ today: () => "2026-12-25" });
    await m.s.repos.settings.setLevel("INT");
    await m.s.repos.reviews.create({ frontKo: "a", contextKo: "b", backEn: "Hi.", sourceType: "shadowing", sourceLessonId: "INT-TRV-01" }, "2026-12-24");
    await renderWith(<LessonStartScreen lessonId="INT-TRV-01" />, m.s);
    await fireEvent.press(await screen.findByTestId("lesson-start"));
    expect(m.nav.push).toHaveBeenCalledWith("/review?from=routine&lesson=INT-TRV-01");
  });
  it("routeForStep", () => {
    expect(routeForStep("X", "shadow")).toBe("/lesson/X/shadow");
    expect(routeForStep("X", "wrapup")).toBe("/lesson/X/done");
  });
});
