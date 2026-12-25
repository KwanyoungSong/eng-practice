// TASK-037 S07 따라 하기
import "../helpers/window";
import React from "react";
import { act, fireEvent, screen } from "@testing-library/react-native";
import { ShadowScreen } from "../../src/screens/ShadowScreen";
import { makeServices, renderWith, resetStores } from "../helpers/services";
import { setWindow } from "../helpers/window";
import { useLessonSession } from "../../src/state/lessonSession";

beforeEach(() => { resetStores(); setWindow(390, 844); });

async function setup(over: (m: Awaited<ReturnType<typeof makeServices>>) => void = () => {}) {
  const m = await makeServices();
  over(m);
  await m.s.repos.settings.setLevel("INT");
  useLessonSession.getState().start("INT-TRV-01", 1);
  await renderWith(<ShadowScreen lessonId="INT-TRV-01" />, m.s);
  await screen.findByTestId("shadow-record");
  await act(async () => {}); // 마이크 확인 완료 대기
  return m;
}
const sayNow = async (m: any, text: string) => {
  await fireEvent.press(screen.getByTestId("shadow-record"));
  await act(async () => m.stt.say(text));
};

describe("S07 shadow", () => {
  it("인식 결과 주입 → 판정·강조 단어 (512=five twelve)", async () => {
    const m = await setup();
    await sayNow(m, "hi I'm in room five twelve and there's a problem with my");
    expect(screen.getByTestId("verdict-pass")).toBeTruthy();
    expect(screen.getByText("통과 · 일치율 93%")).toBeTruthy();
    expect(screen.getByTestId("word-11-missing")).toBeTruthy(); // room.
    expect((await m.s.repos.progress.shadowAttempts("INT-TRV-01"))[0].bestScore).toBe(93);
  });
  it("60~79 = 다시 해 보기 권장 + 0.75x 제안, <60 = 두 덩어리 제안", async () => {
    const m = await setup();
    await fireEvent.press(screen.getByTestId("shadow-next")); // "The air conditioner isn't working."
    await sayNow(m, "the conditioner is working");
    expect(screen.getByTestId("verdict-almost")).toBeTruthy();
    expect(screen.getByTestId("suggest-slow")).toBeTruthy();
    expect(screen.getByTestId("word-1-missing")).toBeTruthy();
    expect(screen.getByTestId("word-3-missing")).toBeTruthy();
    await sayNow(m, "air");
    expect(screen.getByTestId("verdict-retry")).toBeTruthy();
    expect(screen.getByTestId("suggest-split").props.children).toBe('두 덩어리로 나눠 따라 해 보세요: "The air" / "conditioner isn\'t working."');
  });
  it("재시도 시 최고 점수 유지", async () => {
    const m = await setup();
    await sayNow(m, "hi I'm in room 512 and there's a problem with my room");
    await sayNow(m, "hi room");
    expect(screen.getByTestId("shadow-best").props.children).toBe("최고 100%");
    expect((await m.s.repos.progress.shadowAttempts("INT-TRV-01"))[0]).toMatchObject({ bestScore: 100, lastVerdict: "retry" });
  });
  it("내 목소리 듣기: 지원 시 재생, persist 미지원이면 버튼 숨김·안내", async () => {
    const m = await setup();
    await sayNow(m, "hello");
    await fireEvent.press(screen.getByTestId("shadow-myvoice"));
    expect(m.recordings.play).toHaveBeenCalledWith("file:///cache/recordings/r.wav");
    expect(useLessonSession.getState().recordingUris).toEqual(["file:///cache/recordings/r.wav"]);
  });
  it("persist 미지원 기기", async () => {
    const m = await setup((x) => (x.stt.caps = { available: true, onDevice: true, persist: false }));
    await sayNow(m, "hello");
    expect(screen.queryByTestId("shadow-myvoice")).toBeNull();
    expect(screen.getByTestId("shadow-myvoice-unsupported")).toBeTruthy();
  });
  it("빈 인식 → 다시 말해 주세요, 권한 거부 → S15", async () => {
    const m = await setup();
    await sayNow(m, "");
    expect(screen.getByTestId("shadow-empty")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("shadow-record"));
    await act(async () => m.stt.fail("PERMISSION_DENIED"));
    expect(screen.getByTestId("mic-modal-PERMISSION_DENIED")).toBeTruthy();
  });
  it("원어민 듣기는 레슨 속도로, 다음 단계 → 역할극", async () => {
    const m = await setup();
    await fireEvent.press(screen.getByTestId("speed-0.75"));
    await fireEvent.press(screen.getByTestId("shadow-listen"));
    expect(m.tts.spoken[0]).toMatchObject({ rate: 0.75, text: "Hi, I'm in room 512, and there's a problem with my room." });
    await fireEvent.press(screen.getByTestId("shadow-finish"));
    expect(m.nav.push).toHaveBeenCalledWith("/lesson/INT-TRV-01/roleplay");
  });
  it("태블릿: 8문장 목록", async () => {
    setWindow(1180, 820);
    await setup();
    expect(screen.getByTestId("shadow-item-7")).toBeTruthy();
  });
});

describe("S07 — iter-02 TASK-066", () => {
  it("녹음 중 다음 문장 → 이전 결과가 새 카드에 안 나오고 저장도 안 됨", async () => {
    const m = await setup();
    await fireEvent.press(screen.getByTestId("shadow-record"));
    await fireEvent.press(screen.getByTestId("shadow-next"));
    expect(m.stt.cancelled).toBe(1);
    await act(async () => m.stt.say("hi I'm in room 512"));
    expect(screen.queryByTestId("shadow-result")).toBeNull();
    expect(screen.getByTestId("shadow-record")).toBeTruthy();
    expect(await m.s.repos.progress.shadowAttempts("INT-TRV-01")).toEqual({});
    expect(useLessonSession.getState().shadowResults).toEqual({});
  });
  it("녹음 중 다음 단계로 가도 버림", async () => {
    const m = await setup();
    await fireEvent.press(screen.getByTestId("shadow-record"));
    await fireEvent.press(screen.getByTestId("shadow-finish"));
    expect(m.stt.cancelled).toBe(1);
    expect(m.nav.push).toHaveBeenCalledWith("/lesson/INT-TRV-01/roleplay");
  });
  it("koreanHelp 끔에서도 문장 뜻 표시", async () => {
    const m = await makeServices();
    await m.s.repos.settings.setLevel("ADV");
    useLessonSession.getState().start("INT-TRV-01", 1);
    await renderWith(<ShadowScreen lessonId="INT-TRV-01" />, m.s);
    expect((await screen.findByTestId("shadow-ko")).props.children).toBe("안녕하세요, 512호인데요, 방에 문제가 있어요.");
  });
  it("와일드카드: 다른 이름으로 말해도 100%", async () => {
    const m = await makeServices();
    await m.s.repos.settings.setLevel("BEG");
    useLessonSession.getState().start("BEG-BIZ-01", 1);
    await renderWith(<ShadowScreen lessonId="BEG-BIZ-01" />, m.s);
    await screen.findByTestId("shadow-record");
    await act(async () => {});
    for (let i = 0; i < 2; i++) await fireEvent.press(screen.getByTestId("shadow-next"));
    const en = screen.getByTestId("shadow-en").props.children as string;
    expect(en).toContain("Jihoon");
    await sayNow(m, en.replace("Jihoon", "Min Su"));
    expect(screen.getByText("통과 · 일치율 100%")).toBeTruthy();
  });
});
