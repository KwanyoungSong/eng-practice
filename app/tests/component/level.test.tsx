// TASK-033 S02 진단 / S03 레벨 선택
import "../helpers/window";
import React from "react";
import { fireEvent, screen } from "@testing-library/react-native";
import { DiagnosisScreen } from "../../src/screens/DiagnosisScreen";
import { LevelScreen } from "../../src/screens/LevelScreen";
import { makeServices, renderWith, resetStores } from "../helpers/services";
import { setWindow } from "../helpers/window";

beforeEach(() => { resetStores(); setWindow(390, 844); });

describe("S02 diagnosis", () => {
  it("6문항 응답 → 추천 표시(근거 포함) → 이 레벨로 시작 시 저장·튜토리얼", async () => {
    const m = await makeServices();
    await renderWith(<DiagnosisScreen />, m.s);
    expect(screen.getByTestId("dx-progress").props.children).toBe("1 / 6");
    for (const v of [true, true, true, false, false, false]) await fireEvent.press(screen.getByTestId(v ? "dx-can" : "dx-cannot"));
    expect(screen.getByTestId("dx-result").props.children).toBe("중급 (B1–B2)");
    expect(screen.getByText(/I can enter unprepared/)).toBeTruthy();
    await fireEvent.press(screen.getByText("이 레벨로 시작"));
    expect(await m.s.repos.settings.getAll()).toMatchObject({ level: "INT", onboarded: true, tutorialPending: true });
    expect(m.nav.replace).toHaveBeenCalledWith("/tutorial");
  });
  it("다른 레벨 선택 → S03 (추천 전달)", async () => {
    const m = await makeServices();
    await renderWith(<DiagnosisScreen />, m.s);
    for (let i = 0; i < 6; i++) await fireEvent.press(screen.getByTestId("dx-cannot"));
    expect(screen.getByTestId("dx-result").props.children).toBe("초급 (A1–A2)");
    await fireEvent.press(screen.getByText("다른 레벨 선택"));
    expect(m.nav.push).toHaveBeenCalledWith("/level?recommended=BEG");
  });
  it("태블릿: 왼쪽 진행표", async () => {
    setWindow(820, 1180);
    const m = await makeServices();
    await renderWith(<DiagnosisScreen />, m.s);
    expect(screen.getByTestId("layout-tablet")).toBeTruthy();
    expect(screen.getByTestId("dx-row-D6")).toBeTruthy();
  });
});

describe("S03 level", () => {
  it("추천 표시, 선택 → setting 저장(레벨 기본 속도) → 튜토리얼", async () => {
    const m = await makeServices();
    await renderWith(<LevelScreen recommended="ADV" />, m.s);
    expect(screen.getAllByTestId("level-recommended")).toHaveLength(1);
    await fireEvent.press(screen.getByTestId("level-BEG"));
    expect(await m.s.repos.settings.getAll()).toMatchObject({ level: "BEG", ttsRate: 0.75, onboarded: true, tutorialPending: true });
    expect(m.nav.replace).toHaveBeenCalledWith("/tutorial");
  });
});
