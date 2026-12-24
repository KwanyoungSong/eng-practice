// TASK-034 S04 홈
import "../helpers/window";
import React from "react";
import { fireEvent, screen } from "@testing-library/react-native";
import { HomeScreen } from "../../src/screens/HomeScreen";
import { makeServices, renderWith, resetStores } from "../helpers/services";
import { setWindow } from "../helpers/window";

beforeEach(() => { resetStores(); setWindow(390, 844); });

describe("S04 home", () => {
  it.each(["BEG", "INT", "ADV"] as const)("레벨 %s × 상황 3개: 각 ≥1 카드", async (lv) => {
    const m = await makeServices();
    await m.s.repos.settings.setLevel(lv);
    await renderWith(<HomeScreen />, m.s);
    for (const si of ["BIZ", "DAY", "TRV"] as const) {
      await fireEvent.press(await screen.findByTestId(`sit-${si}`));
      expect(screen.getByTestId(`lesson-card-${lv}-${si}-01`)).toBeTruthy();
    }
  });
  it("완료 체크, 복습 0개면 버튼 숨김 / N개면 표시, 레벨·연속일", async () => {
    const m = await makeServices();
    await m.s.repos.settings.setLevel("INT");
    await m.s.repos.progress.markCompleted("INT-TRV-01");
    await m.s.repos.study.addSeconds("2026-12-24", 60);
    await renderWith(<HomeScreen />, m.s);
    expect((await screen.findByTestId("lesson-status-INT-TRV-01")).props.children).toBe("✓ 완료");
    expect(screen.queryByTestId("home-review")).toBeNull();
    expect(screen.getByTestId("home-level").props.children).toBe("중급 (B1–B2) · 연속 1일");
  });
  it("복습 카드 있으면 '오늘 복습 N개' → /review", async () => {
    const m = await makeServices({ today: () => "2026-12-25" });
    await m.s.repos.settings.setLevel("INT");
    await m.s.repos.reviews.create({ frontKo: "a", contextKo: "b", backEn: "Hello.", sourceType: "shadowing", sourceLessonId: "INT-TRV-01" }, "2026-12-24");
    await renderWith(<HomeScreen />, m.s);
    await fireEvent.press(await screen.findByText("오늘 복습 1개"));
    expect(m.nav.push).toHaveBeenCalledWith("/review");
  });
  it("폰: 카드 탭 → 레슨 화면, 오프라인 배지", async () => {
    const m = await makeServices({ isOnline: async () => false });
    await m.s.repos.settings.setLevel("INT");
    await renderWith(<HomeScreen />, m.s);
    expect(await screen.findByTestId("home-offline")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("lesson-card-INT-TRV-01"));
    expect(m.nav.push).toHaveBeenCalledWith("/lesson/INT-TRV-01");
  });
  it("태블릿: 2칸, 카드 탭 → 오른쪽 상세 → 시작", async () => {
    setWindow(1180, 820);
    const m = await makeServices();
    await m.s.repos.settings.setLevel("BEG");
    await renderWith(<HomeScreen />, m.s);
    expect(await screen.findByTestId("layout-tablet")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("sit-DAY"));
    await fireEvent.press(screen.getByTestId("lesson-card-BEG-DAY-01"));
    await fireEvent.press(screen.getByTestId("home-detail-start"));
    expect(m.nav.push).toHaveBeenCalledWith("/lesson/BEG-DAY-01");
  });
});
