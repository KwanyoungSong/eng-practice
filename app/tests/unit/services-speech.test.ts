// TASK-005 speech 목 / TASK-020 DeviceTts / TASK-021 DeviceStt / TASK-022 recordings
import * as SpeechMock from "../mocks/expo-speech";
import * as SrMock from "../mocks/expo-speech-recognition";
import * as FsMock from "../mocks/expo-file-system";
import { DeviceStt, DeviceTts, mapSttError, MAX_LISTEN_MS, playQueue, SILENCE_MS } from "../../src/services/speech";
import { clearRecordings, recordingsDir } from "../../src/services/recordings";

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
  it("cleanup 호출 시 폴더 비움", () => {
    const d = recordingsDir();
    FsMock.__addFile(d.uri, "a.wav");
    FsMock.__addFile(d.uri, "b.wav");
    expect(clearRecordings()).toBe(2);
    expect(recordingsDir().list()).toHaveLength(0);
    expect(clearRecordings()).toBe(0);
  });
});
