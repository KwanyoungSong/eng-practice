// iter-05 단위: TASK-096 시계 / 103 오디오 세션 / 104 음성 고르기 / 106 지연 계측 / 110 설정 값 / 111 학습 루틴 이름
import fs from "node:fs";
import path from "node:path";
import { AppState } from "react-native";
import * as SpeechMock from "../mocks/expo-speech";
import { FakeClock } from "../helpers/services";
import { freshRepos } from "../helpers/db";
import { realClock } from "../../src/services/clock";
import { DeviceTts, TTS_START_MS, ttsTimeoutMs } from "../../src/services/speech";
import { initPlaybackSession } from "../../src/services/audioSession";
import { resolveVoice, selectableVoices, Voice, voiceName, voiceQuality } from "../../src/lib/voices";
import { LatencyRecorder } from "../../src/lib/latency";
import { TURN_GAPS } from "../../src/data/repos/settings";
import { loadRoutine } from "../../src/content/source";

const flush = async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); };

describe("TASK-096 시계", () => {
  it("realClock: ms 뒤 1회, 취소하면 0회", () => {
    jest.useFakeTimers();
    try {
      const a = jest.fn();
      const b = jest.fn();
      realClock.after(100, a);
      realClock.after(100, b)();
      jest.advanceTimersByTime(99);
      expect(a).not.toHaveBeenCalled();
      jest.advanceTimersByTime(1000);
      expect([a.mock.calls.length, b.mock.calls.length]).toEqual([1, 0]);
    } finally {
      jest.useRealTimers();
    }
  });
  it("FakeClock: 시각 순서대로, 부르는 중 걸린 일도 때가 되면 부름", () => {
    const c = new FakeClock();
    const t0 = c.now();
    const seen: [string, number][] = [];
    const log = (n: string) => seen.push([n, c.now() - t0]);
    c.after(20, () => log("b"));
    c.after(10, () => { log("a"); c.after(5, () => log("a2")); });
    c.after(30, () => log("late"));
    c.advance(25);
    expect(seen).toEqual([["a", 10], ["a2", 15], ["b", 20]]);
    expect([c.now() - t0, c.pending()]).toEqual([25, 1]);
  });
  it("테스트가 실제로 흐른 시간을 쓰지 않음 (tests/ 전체 검색)", () => {
    const root = path.join(__dirname, "..");
    const files = (fs.readdirSync(root, { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f) && !f.endsWith("iter05.test.ts"));
    expect(files.length).toBeGreaterThan(30);
    const bad = files.flatMap((f) => fs.readFileSync(path.join(root, f), "utf8").split("\n").flatMap((l, i) => (/performance\.now|setTimeout\(|Date\.now\(/.test(l) ? [`${f}:${i + 1}`] : [])));
    expect(bad).toEqual([]);
  });
});

describe("TASK-103 재생 오디오 세션", () => {
  const audio = () => jest.requireMock("expo-audio");
  it("무음 모드에서도 재생, 다른 소리와 섞지 않음, 녹음 설정은 끔", async () => {
    audio().setAudioModeAsync.mockClear();
    await initPlaybackSession();
    expect(audio().setAudioModeAsync.mock.calls).toEqual([[{ playsInSilentMode: true, interruptionMode: "doNotMix", allowsRecording: false }]]);
  });
  it("실패해도 예외를 던지지 않음", async () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    audio().setAudioModeAsync.mockRejectedValueOnce(new Error("native"));
    await expect(initPlaybackSession()).resolves.toBeUndefined();
    warn.mockRestore();
  });
});

const v = (id: string, name: string, language = "en-US", reported?: string): Voice => ({ id, name, language, quality: voiceQuality(id, reported) });
const AVA = v("com.apple.voice.premium.en-US.Ava", "Ava(프리미엄)", "en-US", "Default");
const ZOE = v("com.apple.voice.premium.en-US.Zoe", "Zoe (Premium)");
const EVAN = v("com.apple.voice.enhanced.en-US.Evan", "Evan(고품질)", "en-US", "Enhanced");
const SAM = v("com.apple.voice.compact.en-US.Samantha", "Samantha");
const BELLS = v("com.apple.speech.synthesis.voice.Bells", "Bells");
const EDDY = v("com.apple.eloquence.en-US.Eddy", "Eddy");
const DAN = v("com.apple.voice.premium.en-GB.Daniel", "Daniel", "en-GB");

describe("TASK-104 음성 고르기", () => {
  it("음질은 ID로: 프리미엄을 Default로 알려 줘도 premium", () => {
    expect([AVA, EVAN, SAM, v("x", "x", "en-US", "Enhanced")].map((x) => x.quality)).toEqual(["premium", "enhanced", "default", "enhanced"]);
  });
  it("목록: 미국 영어만(en_US 포함), 장난 음성 제외, 음질 → 이름순", () => {
    const us = v("com.apple.voice.compact.en_US.Fred", "Fred", "en_US");
    expect(selectableVoices([SAM, BELLS, EDDY, DAN, ZOE, EVAN, us, AVA]).map((x) => x.id)).toEqual([AVA, ZOE, EVAN, us, SAM].map((x) => x.id));
  });
  it.each([
    ["자동: 프리미엄", [SAM, EVAN, ZOE, AVA], null, AVA.id],
    ["자동: 고품질", [SAM, EVAN], null, EVAN.id],
    ["자동: 기본만 있으면 지정 안 함", [SAM, BELLS, EDDY, DAN], null, undefined],
    ["고른 음성이 자동보다 앞섬", [SAM, AVA], SAM.id, SAM.id],
    ["지워진 음성 → 자동", [SAM, AVA], "gone", AVA.id],
    ["지워졌고 고품질도 없음", [SAM], "gone", undefined],
    ["목록이 빔", [], AVA.id, undefined],
  ])("%s", (_n, all, chosen, want) => expect(resolveVoice(all as Voice[], chosen as string | null)).toBe(want));
  it("이름 끝 괄호는 뗀다", () => {
    expect([AVA, ZOE, EVAN, SAM].map((x) => voiceName(x.name))).toEqual(["Ava", "Zoe", "Evan", "Samantha"]);
    expect(voiceName("(x)")).toBe("(x)");
  });
});

describe("TASK-104 DeviceTts", () => {
  const native = (id: string, quality = "Default") => ({ identifier: id, name: id, language: "en-US", quality });
  const list = SpeechMock.getAvailableVoicesAsync as jest.Mock;
  const mute = () => SpeechMock.speak.mockImplementationOnce((text: string, options: any) => { SpeechMock.__calls.push({ text, options }); }); // 시작 신호가 없는 기기
  beforeEach(() => SpeechMock.__reset());
  afterEach(() => { list.mockImplementation(async () => SpeechMock.__voices); jest.restoreAllMocks(); });
  const voices = () => SpeechMock.__calls.map((c) => c.options.voice);

  it("자동이면 기기의 가장 좋은 음성, 받고 돌아오면 앱을 다시 켜지 않아도 새 음성", async () => {
    let onChange!: (s: string) => void;
    jest.spyOn(AppState, "addEventListener").mockImplementation(((_e: string, cb: any) => { onChange = cb; return { remove() {} }; }) as any);
    list.mockResolvedValue([native(SAM.id)]);
    const tts = new DeviceTts(new FakeClock());
    await flush();
    tts.speak("a", { rate: 1, voiceId: null, onDone() {} });
    list.mockResolvedValue([native(SAM.id), native(AVA.id)]);
    onChange("background");
    onChange("active");
    await flush();
    tts.speak("b", { rate: 1, voiceId: null, onDone() {} });
    expect(voices()).toEqual([undefined, AVA.id]);
    expect(list).toHaveBeenCalledTimes(2);
  });
  it("음성을 지정했는데 시작하지 않으면 3초 뒤 음성 없이 한 번 더, onDone은 1회", () => {
    const clock = new FakeClock();
    const tts = new DeviceTts(clock);
    const done = jest.fn();
    const started = jest.fn();
    mute();
    tts.speak("one two", { rate: 1, voiceId: "broken", onStart: started, onDone: done });
    clock.advance(TTS_START_MS - 1);
    expect(SpeechMock.__calls).toHaveLength(1);
    clock.advance(1);
    expect(voices()).toEqual(["broken", undefined]);
    expect(started).toHaveBeenCalledTimes(1);
    SpeechMock.__calls[0].options.onDone(); // 앞 시도의 늦은 신호
    expect(done).not.toHaveBeenCalled();
    SpeechMock.__finishCurrent();
    clock.advance(60_000);
    expect(done).toHaveBeenCalledTimes(1);
    expect(clock.pending()).toBe(0);
  });
  it("다시 재생도 신호가 없으면 안전 시간에 끝남 (멈추지 않음)", () => {
    const clock = new FakeClock();
    const done = jest.fn();
    mute();
    mute();
    new DeviceTts(clock).speak("one two", { rate: 1, voiceId: "broken", onDone: done });
    clock.advance(TTS_START_MS + ttsTimeoutMs("one two", 1) - 1);
    expect(done).not.toHaveBeenCalled();
    clock.advance(1);
    expect(done).toHaveBeenCalledTimes(1);
  });
  it("시작했거나 음성을 지정하지 않았으면 다시 재생하지 않음", () => {
    const clock = new FakeClock();
    const tts = new DeviceTts(clock);
    tts.speak("long ".repeat(20), { rate: 1, voiceId: "ok", onDone() {} });
    clock.advance(TTS_START_MS * 2);
    expect(SpeechMock.__calls).toHaveLength(1);
    tts.stop();
    mute();
    tts.speak("long ".repeat(20), { rate: 1, voiceId: null, onDone() {} });
    clock.advance(TTS_START_MS * 2);
    expect(SpeechMock.__calls).toHaveLength(2);
  });
  it("감시 중에 멈추면 다시 재생하지 않음", () => {
    const clock = new FakeClock();
    const tts = new DeviceTts(clock);
    mute();
    tts.speak("a", { rate: 1, voiceId: "broken", onDone() {} });
    tts.stop();
    clock.advance(60_000);
    expect(SpeechMock.__calls).toHaveLength(1);
  });
});

it("TASK-106 지연 계측에서 일부러 둔 간격을 뺀다. 다음 턴에는 남지 않음", () => {
  let t = 0;
  const r = new LatencyRecorder(() => t);
  r.speechEnd(); r.exclude(1000); t = 2500; r.ttsStart();
  r.speechEnd(); t = 3000; r.ttsStart();
  expect(r.samples).toEqual([1500, 500]);
});

describe("TASK-110 설정 값", () => {
  it("대화 간격과 튜토리얼 표시가 저장되고 다시 읽힘, 레벨을 바꿔도 그대로", async () => {
    const { repos } = await freshRepos();
    for (const g of TURN_GAPS) {
      await repos.settings.set("turnGapMs", g);
      expect((await repos.settings.getAll()).turnGapMs).toBe(g);
    }
    await repos.settings.set("tutorialPending", true);
    await repos.settings.setLevel("BEG");
    expect(await repos.settings.getAll()).toMatchObject({ turnGapMs: 2000, tutorialPending: true });
  });
  it("목록에 없는 간격은 1000", async () => {
    const { repos } = await freshRepos();
    for (const bad of [700, NaN, -1]) {
      await repos.settings.set("turnGapMs", bad as any);
      expect((await repos.settings.getAll()).turnGapMs).toBe(1000);
    }
  });
});

it("TASK-111 학습 루틴 이름: 약호(M1~M7)와 전문 용어 없음", () => {
  const names = Object.fromEntries(loadRoutine().steps.map((s: any) => [s.type ?? s.id, s.methodName]));
  expect(Object.values(names)).toEqual(["간격을 두고 반복하기", "내 수준에 맞는 영어 듣기", "따라 말하기 (쉐도잉)", "목표가 있는 역할극", "고친 문장 다시 말하기", "복습 날짜 정하기"]);
});
