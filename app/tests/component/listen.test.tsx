// TASK-036 S06 듣기 (TTS 목)
import "../helpers/window";
import React from "react";
import { fireEvent, screen, act } from "@testing-library/react-native";
import { ListenScreen } from "../../src/screens/ListenScreen";
import { makeServices, renderWith, resetStores } from "../helpers/services";
import { setWindow } from "../helpers/window";
import { useLessonSession } from "../../src/state/lessonSession";

beforeEach(() => { resetStores(); setWindow(390, 844); });

async function setup(rate: 0.75 | 1 = 1) {
  const m = await makeServices();
  await m.s.repos.settings.setLevel("INT");
  useLessonSession.getState().start("INT-TRV-01", rate);
  await renderWith(<ListenScreen lessonId="INT-TRV-01" />, m.s);
  await screen.findByTestId("listen-play");
  return m;
}

describe("S06 listen", () => {
  it("순차 재생 순서·강조 인덱스", async () => {
    const m = await setup();
    await fireEvent.press(screen.getByTestId("listen-play"));
    expect(m.tts.spoken[0].text).toBe("Front desk, this is Sam. How can I help you?");
    expect(screen.getByTestId("line-0").props.accessibilityState.selected).toBe(true);
    await act(async () => m.tts.finish());
    expect(m.tts.spoken[1].text).toMatch(/^Hi, I'm in room 512/);
    expect(screen.getByTestId("line-1").props.accessibilityState.selected).toBe(true);
    expect(screen.getByTestId("line-0").props.accessibilityState.selected).toBe(false);
  });
  it("줄 탭 = 그 줄만 재생", async () => {
    const m = await setup();
    await fireEvent.press(screen.getByTestId("line-4"));
    expect(m.tts.spoken.map((x) => x.text)).toEqual(["Let me check… I have a quieter room on the ninth floor. It's a little smaller, though."]);
    await act(async () => m.tts.finish());
    expect(m.tts.spoken).toHaveLength(1);
  });
  it("속도 0.75 전달·레슨 안에서 유지", async () => {
    const m = await setup();
    await fireEvent.press(screen.getByTestId("speed-0.75"));
    await fireEvent.press(screen.getByTestId("listen-play"));
    expect(m.tts.spoken[0].rate).toBe(0.75);
    expect(useLessonSession.getState().rate).toBe(0.75);
  });
  it("자막 off 시 영어 미노출, 다음 단계", async () => {
    const m = await setup();
    await fireEvent.press(screen.getByTestId("toggle-subtitles"));
    expect(screen.queryByText("Front desk, this is Sam. How can I help you?")).toBeNull();
    expect(screen.getByTestId("line-en-0").props.children).toBe("••• (자막 꺼짐)");
    await fireEvent.press(screen.getByTestId("listen-next"));
    expect(m.nav.push).toHaveBeenCalledWith("/lesson/INT-TRV-01/shadow");
  });
});
