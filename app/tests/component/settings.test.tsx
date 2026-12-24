// TASK-045 S14 설정
import React from "react";
import { fireEvent, screen } from "@testing-library/react-native";
import { SettingsScreen } from "../../src/screens/SettingsScreen";
import { makeServices, renderWith, resetStores } from "../helpers/services";
import { useSettingsStore } from "../../src/state/settingsStore";

beforeEach(resetStores);

async function setup() {
  const m = await makeServices();
  await m.s.repos.settings.setLevel("INT");
  await m.s.repos.settings.set("onboarded", true);
  await useSettingsStore.getState().load(m.s.repos.settings);
  await renderWith(<SettingsScreen />, m.s);
  await screen.findByTestId("set-voice-v1");
  return m;
}

describe("S14 settings", () => {
  it("각 설정 저장 → DB 재로드 값 일치", async () => {
    const m = await setup();
    await fireEvent.press(screen.getByTestId("set-rate-0.75"));
    await fireEvent.press(screen.getByTestId("set-subtitles"));
    await fireEvent.press(screen.getByTestId("set-korean"));
    await fireEvent.press(screen.getByTestId("set-input-text"));
    await fireEvent.press(screen.getByTestId("set-voice-v2"));
    const got = await m.s.repos.settings.getAll();
    expect(got).toMatchObject({ ttsRate: 0.75, subtitlesDefault: false, koreanHelp: false, inputMode: "text", ttsVoiceId: "v2", level: "INT" });
    expect(screen.getByTestId("set-voice-v2").props.accessibilityState.selected).toBe(true);
  });
  it("레벨 변경 → 레벨 기본값 적용 (ADV: 한국어 설명 끔)", async () => {
    const m = await setup();
    await fireEvent.press(screen.getByTestId("set-level-ADV"));
    expect(await m.s.repos.settings.getAll()).toMatchObject({ level: "ADV", koreanHelp: false });
  });
  it("음성 미리 듣기 = 선택 음성 TTS", async () => {
    const m = await setup();
    await fireEvent.press(screen.getByTestId("set-preview-v1"));
    expect(m.tts.spoken[0]).toMatchObject({ voiceId: "v1" });
  });
  it("데이터 안내 다시 보기", async () => {
    await setup();
    await fireEvent.press(screen.getByTestId("set-privacy"));
    expect(screen.getByTestId("notice-text-only")).toBeTruthy();
  });
  it("모두 삭제: 2단계 확인 → 데이터 0 → onboarding 리다이렉트", async () => {
    const m = await setup();
    await m.s.repos.reviews.create({ frontKo: "a", contextKo: "b", backEn: "Hello.", sourceType: "shadowing", sourceLessonId: "INT-TRV-01" }, "2026-12-24");
    await fireEvent.press(screen.getByTestId("set-wipe"));
    expect(screen.getByTestId("set-wipe-confirm-1")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("set-wipe-yes"));
    expect(screen.getByTestId("set-wipe-confirm-2")).toBeTruthy();
    expect(m.nav.replace).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId("set-wipe-yes"));
    expect(m.nav.replace).toHaveBeenCalledWith("/onboarding");
    expect(m.recordings.clear).toHaveBeenCalled();
    const repos = m.repos();
    expect(await repos.reviews.all()).toHaveLength(0);
    expect((await repos.settings.getAll()).onboarded).toBe(false);
    expect(useSettingsStore.getState().loaded).toBe(false);
  });
  it("삭제 취소", async () => {
    const m = await setup();
    await fireEvent.press(screen.getByTestId("set-wipe"));
    await fireEvent.press(screen.getByTestId("set-wipe-no"));
    expect(screen.queryByTestId("set-wipe-confirm-1")).toBeNull();
    expect(m.nav.replace).not.toHaveBeenCalled();
  });
});
