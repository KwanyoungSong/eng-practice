// TASK-005 speech 목 / TASK-020 DeviceTts / TASK-021 DeviceStt / TASK-022 recordings
import * as SpeechMock from "../mocks/expo-speech";
import * as SrMock from "../mocks/expo-speech-recognition";
import * as FsMock from "../mocks/expo-file-system";
import { DeviceStt, DeviceTts, mapSttError, MAX_LISTEN_MS, playQueue, SILENCE_MS, ttsTimeoutMs, VOICE_END_SILENCE_MS } from "../../src/services/speech";
import { clearRecordings, playRecording, recordingsDir, stopRecordingPlayback } from "../../src/services/recordings";

beforeEach(() => {
  SpeechMock.__reset();
  SrMock.__reset();
});

describe("DeviceTts", () => {
  const tts = new DeviceTts();
  it("rate·voice 전달, onDone 호출", () => {
    const done = jest.fn();
    tts.speak("Hello", { rate: 0.75, voiceId: "en-us-1", onDone: done });
    expect(SpeechMock.__calls[0]).toMatchObject({ text: "Hello", options: { language: "en-US", rate: 0.75, voice: "en-us-1" } });
    SpeechMock.__finishCurrent();
    expect(done).toHaveBeenCalledTimes(1);
  });
  it("큐 순서대로 재생, 줄 콜백", () => {
    const lines: number[] = [];
    const done = jest.fn();
    playQueue(tts, ["a", "b", "c"], { rate: 1, onLine: (i) => lines.push(i), onDone: done });
    SpeechMock.__finishCurrent();
    SpeechMock.__finishCurrent();
    SpeechMock.__finishCurrent();
    expect(SpeechMock.__calls.map((c) => c.text)).toEqual(["a", "b", "c"]);
    expect(lines).toEqual([0, 1, 2]);
    expect(done).toHaveBeenCalledTimes(1);
  });
  it("stop 시 이후 콜백 중단", () => {
    const done = jest.fn();
    const q = playQueue(tts, ["a", "b"], { rate: 1, onLine: () => {}, onDone: done });
    q.stop();
    SpeechMock.__finishCurrent();
    expect(SpeechMock.__calls).toHaveLength(1);
    expect(done).not.toHaveBeenCalled();
  });
  it("en-* 음성만 노출", async () => {
    expect((await tts.listVoices()).map((v) => v.language)).toEqual(["en-US", "en-GB"]);
  });
});

describe("DeviceStt", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());
  const stt = new DeviceStt();

  it("옵션: en-US, interim, 기기 내 인식, persist", () => {
    stt.listen({ onFinal: jest.fn(), onError: jest.fn() }, { persist: true, outputDirectory: "file:///cache/recordings" });
    expect(SrMock.__state.lastOptions).toMatchObject({
      lang: "en-US", interimResults: true, requiresOnDeviceRecognition: true, recordingOptions: { persist: true, outputDirectory: "file:///cache/recordings" },
    });
  });
  it("결과 → end 시 최종 텍스트·녹음 경로", () => {
    const onFinal = jest.fn();
    const onInterim = jest.fn();
    stt.listen({ onFinal, onInterim, onError: jest.fn() });
    SrMock.__emit("result", { isFinal: false, results: [{ transcript: "hello" }] });
    SrMock.__emit("result", { isFinal: true, results: [{ transcript: "hello there " }] });
    SrMock.__emit("audioend", { uri: "file:///cache/recordings/r1.wav" });
    SrMock.__emit("end");
    expect(onInterim).toHaveBeenCalledWith("hello");
    expect(onFinal).toHaveBeenCalledWith("hello there", "file:///cache/recordings/r1.wav");
  });
  it("마지막 결과 후 5초 무음 → stop", () => {
    const onFinal = jest.fn();
    stt.listen({ onFinal, onError: jest.fn() });
    jest.advanceTimersByTime(SILENCE_MS - 100);
    SrMock.__emit("result", { isFinal: false, results: [{ transcript: "hi" }] });
    jest.advanceTimersByTime(SILENCE_MS - 100);
    expect(SrMock.ExpoSpeechRecognitionModule.stop).not.toHaveBeenCalled();
    jest.advanceTimersByTime(200);
    expect(SrMock.ExpoSpeechRecognitionModule.stop).toHaveBeenCalled();
    expect(onFinal).toHaveBeenCalledWith("hi", null);
  });
  it("말이 계속돼도 60초에 자동 종료", () => {
    stt.listen({ onFinal: jest.fn(), onError: jest.fn() });
    for (let t = 0; t < MAX_LISTEN_MS; t += 1000) {
      SrMock.__emit("result", { isFinal: false, results: [{ transcript: "talking" }] });
      jest.advanceTimersByTime(1000);
    }
    expect(SrMock.ExpoSpeechRecognitionModule.stop).toHaveBeenCalledTimes(1);
  });
  it("무음만 있으면 빈 결과 (다시 말해 주세요)", () => {
    const onFinal = jest.fn();
    stt.listen({ onFinal, onError: jest.fn() });
    SrMock.__emit("error", { error: "no-speech" });
    SrMock.__emit("end");
    expect(onFinal).toHaveBeenCalledWith("", null);
  });
  it("오류 매핑", () => {
    expect(mapSttError("not-allowed")).toBe("PERMISSION_DENIED");
    expect(mapSttError("language-not-supported")).toBe("NOT_SUPPORTED");
    expect(mapSttError("service-not-allowed")).toBe("NOT_SUPPORTED");
    expect(mapSttError("no-speech")).toBe("NO_SPEECH");
    expect(mapSttError("speech-timeout")).toBe("NO_SPEECH");
    expect(mapSttError("network")).toBe("NETWORK");
    expect(mapSttError("busy")).toBe("UNKNOWN");
    expect(mapSttError("aborted")).toBeNull();
    const onError = jest.fn();
    const onFinal = jest.fn();
    stt.listen({ onFinal, onError });
    SrMock.__emit("error", { error: "network" });
    SrMock.__emit("end");
    expect(onError).toHaveBeenCalledWith("NETWORK");
    expect(onFinal).not.toHaveBeenCalled();
  });
  it("권한 상태·capabilities", async () => {
    expect(await stt.permission()).toBe("granted");
    SrMock.__state.granted = false;
    SrMock.__state.canAskAgain = false;
    expect(await stt.requestPermission()).toBe("blocked");
    SrMock.__state.canAskAgain = true;
    expect(await stt.permission()).toBe("denied");
    SrMock.__state.recording = false;
    expect(await stt.capabilities()).toEqual({ available: true, onDevice: true, persist: false });
  });
});

describe("recordings", () => {
  it("TASK-078 재생 멈춤: 재생 중이면 멈춤, 아니면 아무 일도 없음. 플레이어는 하나를 다시 쓰고 제거하지 않음 (iter-05 ADR-031)", () => {
    const { createAudioPlayer } = jest.requireMock("expo-audio");
    stopRecordingPlayback();
    playRecording("file:///r.wav");
    const player = createAudioPlayer.mock.results.at(-1).value;
    expect(player.play).toHaveBeenCalledTimes(1);
    stopRecordingPlayback();
    stopRecordingPlayback();
    expect(player.pause).toHaveBeenCalled();
    playRecording("file:///r2.wav");
    expect(player.replace).toHaveBeenCalledWith({ uri: "file:///r2.wav" });
    expect(player.play).toHaveBeenCalledTimes(2);
    expect(createAudioPlayer).toHaveBeenCalledTimes(1);
    expect(createAudioPlayer).toHaveBeenCalledWith({ uri: "file:///r.wav" }, { keepAudioSessionActive: true });
    expect(player.remove).not.toHaveBeenCalled();
  });
  it("cleanup 호출 시 폴더 비움", () => {
    const d = recordingsDir();
    FsMock.__addFile(d.uri, "a.wav");
    FsMock.__addFile(d.uri, "b.wav");
    expect(clearRecordings()).toBe(2);
    expect(recordingsDir().list()).toHaveLength(0);
    expect(clearRecordings()).toBe(0);
  });
});

describe("DeviceTts 종료 보장 (TASK-052, ADR-012)", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());
  const opts = () => SpeechMock.__calls[SpeechMock.__calls.length - 1].options;
  const start = (tts = new DeviceTts(), over: object = {}) => {
    const onDone = jest.fn();
    const onStart = jest.fn();
    tts.speak("one two three", { rate: 0.75, onStart, onDone, ...over });
    return { tts, onDone, onStart };
  };
  it.each(["onDone", "onStopped", "onError"])("%s → onDone 1회, 다른 경로가 겹쳐도 1회", (path) => {
    const { onDone, onStart } = start();
    expect(onStart).toHaveBeenCalledTimes(1);
    opts()[path]();
    for (const other of ["onDone", "onStopped", "onError"]) opts()[other]();
    jest.advanceTimersByTime(60_000);
    expect(onDone).toHaveBeenCalledTimes(1);
  });
  it("아무 신호가 없으면 타임아웃: Speech.stop + onDone 1회", () => {
    const { onDone } = start();
    expect(ttsTimeoutMs("one two three", 0.75)).toBe(4000 + (3 * 600) / 0.75);
    jest.advanceTimersByTime(ttsTimeoutMs("one two three", 0.75) - 1);
    expect(onDone).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(SpeechMock.stop).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledTimes(1);
  });
  it("stop() 뒤에는 onDone 0회 (늦은 콜백·타임아웃 포함)", () => {
    const { tts, onDone } = start();
    const o = opts();
    tts.stop();
    o.onDone();
    o.onError();
    jest.advanceTimersByTime(60_000);
    expect(onDone).not.toHaveBeenCalled();
  });
  it("재생 중 새 speak → 먼저 Speech.stop, 끝난 뒤 새 speak → stop 없음", () => {
    const { tts, onDone } = start();
    const second = start(tts);
    expect(SpeechMock.stop).toHaveBeenCalledTimes(1);
    expect(onDone).not.toHaveBeenCalled();
    opts().onDone();
    expect(second.onDone).toHaveBeenCalledTimes(1);
    start(tts);
    expect(SpeechMock.stop).toHaveBeenCalledTimes(1);
  });
  it("기기에 없는 음성 ID는 빼고 재생, 목록을 못 읽었으면 그대로", async () => {
    const tts = new DeviceTts();
    start(tts, { voiceId: "gone" });
    expect(opts().voice).toBe("gone");
    await tts.listVoices();
    start(tts, { voiceId: "gone" });
    expect(opts()).not.toHaveProperty("voice");
    start(tts, { voiceId: "en-us-1" });
    expect(opts().voice).toBe("en-us-1");
    start(tts, { voiceId: "en-gb-1" }); // 미국 영어만 쓴다 (iter-05 §5.3)
    expect(opts()).not.toHaveProperty("voice");
  });
});

describe("DeviceStt 연속 인식 (TASK-053, ADR-012)", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());
  const res = (transcript: string, isFinal = false) => SrMock.__emit("result", { isFinal, results: [{ transcript }] });
  const listen = (o?: object) => {
    const h = { onFinal: jest.fn(), onInterim: jest.fn(), onError: jest.fn() };
    return { ...h, handle: new DeviceStt().listen(h, o) };
  };
  it("시작 옵션: continuous, iosCategory(mode default)", () => {
    listen();
    expect(SrMock.__state.lastOptions).toMatchObject({
      continuous: true, iosCategory: { category: "playAndRecord", categoryOptions: ["defaultToSpeaker", "allowBluetooth"], mode: "default" },
    });
  });
  it("final 2개 + 중간 1개 → 한 문장, 같은 final 반복 무시", () => {
    const { handle, onFinal, onInterim } = listen();
    res("I want");
    res("I want to change", true);
    res("I want to change", true);
    res("rooms ", true);
    res(" please");
    expect(onInterim).toHaveBeenLastCalledWith("I want to change rooms please");
    handle.stop();
    expect(onFinal).toHaveBeenCalledTimes(1);
    expect(onFinal).toHaveBeenCalledWith("I want to change rooms please", null);
  });
  it("결과 전 5초, 결과 뒤 endSilenceMs에 종료", () => {
    const a = listen({ endSilenceMs: VOICE_END_SILENCE_MS });
    jest.advanceTimersByTime(SILENCE_MS - 1);
    expect(a.onFinal).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(a.onFinal).toHaveBeenCalledWith("", null);
    const b = listen({ endSilenceMs: VOICE_END_SILENCE_MS });
    res("hello");
    jest.advanceTimersByTime(VOICE_END_SILENCE_MS - 1);
    expect(b.onFinal).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(b.onFinal).toHaveBeenCalledWith("hello", null);
  });
  it("cancel() 뒤에는 onFinal·onError 0회, 타이머도 멈춤", () => {
    const { handle, onFinal, onError } = listen();
    res("half a sen");
    handle.cancel();
    expect(SrMock.ExpoSpeechRecognitionModule.abort).toHaveBeenCalled();
    SrMock.__emit("error", { error: "network" });
    SrMock.__emit("end");
    jest.advanceTimersByTime(MAX_LISTEN_MS);
    expect(onFinal).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
    expect(SrMock.ExpoSpeechRecognitionModule.stop).not.toHaveBeenCalled();
  });
  it("끝난 뒤의 stop()·cancel()은 다음 인식을 건드리지 않음", () => {
    const a = listen();
    a.handle.stop();
    const b = listen();
    a.handle.stop();
    a.handle.cancel();
    expect(SrMock.__state.running).toBe(true);
    expect(b.onFinal).not.toHaveBeenCalled();
  });
});
