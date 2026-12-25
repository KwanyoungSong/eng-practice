// tester iter-05: 음성 선택(직접 고른 음성), 앱·프록시 제한 시간, 루틴 문구, DeviceTts 와 무음·연속 재생
import fs from "node:fs";
import path from "node:path";
import { AppState } from "react-native";
import { resolveVoice, selectableVoices, Voice, voiceQuality } from "../../src/lib/voices";
import { DeviceTts } from "../../src/services/speech";
import { CLIENT_TIMEOUTS } from "../../src/services/tutorApi";
import routine from "../../content/routine.json";
import * as SpeechMock from "../mocks/expo-speech";
import { FakeClock } from "../helpers/services";

const ROOT = path.resolve(__dirname, "../../..");
const read = (p: string) => fs.readFileSync(path.join(ROOT, p), "utf8");
const v = (id: string, name: string, language: string, reported = "Default"): Voice => ({ id, name, language, quality: voiceQuality(id, reported) });
const US = v("com.apple.voice.compact.en-US.Samantha", "Samantha", "en-US");
const NATHAN = v("com.apple.voice.enhanced.en-US.Nathan", "Nathan(고품질)", "en-US", "Enhanced");
const UK = v("com.apple.voice.premium.en-GB.Serena", "Serena(프리미엄)", "en-GB");
const AU = v("com.apple.voice.compact.en-AU.Karen", "Karen", "en-AU");

describe("TC-016-50 영어 음성 직접 고르기 (REQ-016, PRD §3.3·§10.1 [가정] 22)", () => {
  it("사람 기기의 'Nathan(고품질)'을 자동으로 고른다", () => expect(resolveVoice([US, NATHAN], null)).toBe(NATHAN.id));
  it("'자동'은 더 좋은 다른 억양이 있어도 미국 영어만 고른다", () => {
    expect(resolveVoice([US, UK], null)).toBeUndefined();
    expect(resolveVoice([UK, NATHAN], null)).toBe(NATHAN.id);
  });
  // PRD: 기기에서 쓸 수 있는 영어 음성이 나열된다 / 다른 억양은 직접 선택 / 직접 고른 음성이 자동보다 앞선다
  it("다른 억양의 영어 음성도 목록에 있어 직접 고를 수 있다", () => expect(selectableVoices([US, UK, AU]).map((x) => x.id)).toEqual(expect.arrayContaining([UK.id, AU.id])));
  it("전에 고른 영국 영어 음성이 기기에 있으면 그대로 쓴다", () => expect(resolveVoice([US, NATHAN, UK], UK.id)).toBe(UK.id));
});

describe("TC-N03-50 제한 시간 (NFR-03, ISS-056)", () => {
  it("앱의 제한이 프록시의 전체 상한보다 1초 이상 길다", () => {
    const src = read("proxy/src/handlers/retry.ts");
    for (const k of ["turn", "hint", "feedback"] as const) {
      const total = Number(src.match(new RegExp(`${k}: \\{ totalMs: (\\d+)`))![1]);
      expect(CLIENT_TIMEOUTS[k]).toBeGreaterThanOrEqual(total + 1000);
    }
    expect(CLIENT_TIMEOUTS).toEqual({ turn: 10000, hint: 10000, feedback: 18000 }); // proxy/tests/tester-iter05.test.ts 의 값
  });
});

it("TC-004-50 루틴 문구가 21-routine-patch 표와 같고, 합계는 레벨마다 15분 (REQ-004, ISS-067)", () => {
  const rows = [...read("loop/iter-05/21-routine-patch.md").matchAll(/^\| (\w+) \| .+? \| (.+?) \| 10-research/gm)].map((r) => [r[1], r[2]]);
  expect(rows).toHaveLength(6);
  expect(routine.steps.map((s) => [s.id, s.methodName])).toEqual(rows);
  for (const m of Object.values(routine.minutes)) expect(Object.values(m).reduce((a: number, b: number) => a + b, 0)).toBe(15);
});

describe("TC-005-50 DeviceTts: 음성이 사라지거나 시작하지 않을 때 (REQ-005·007·016, ISS-014·061)", () => {
  const flush = async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); };
  const list = SpeechMock.getAvailableVoicesAsync as jest.Mock;
  beforeEach(() => SpeechMock.__reset());
  afterEach(() => { list.mockImplementation(async () => SpeechMock.__voices); jest.restoreAllMocks(); });
  const native = (x: Voice) => ({ identifier: x.id, name: x.name, language: x.language, quality: "Default" });

  it("음성 목록을 못 읽어도 소리는 나온다. 다음에 앱으로 돌아오면 목록을 다시 읽는다", async () => {
    let onChange!: (s: string) => void;
    jest.spyOn(AppState, "addEventListener").mockImplementation(((_e: string, cb: any) => { onChange = cb; return { remove() {} }; }) as any);
    list.mockRejectedValueOnce(new Error("native"));
    const tts = new DeviceTts(new FakeClock());
    await flush();
    const done = jest.fn();
    tts.speak("a", { rate: 1, voiceId: null, onDone: done });
    expect(SpeechMock.__calls[0].options.voice).toBeUndefined();
    SpeechMock.__finishCurrent();
    expect(done).toHaveBeenCalledTimes(1);
    list.mockResolvedValue([native(NATHAN)]);
    onChange("active");
    await flush();
    tts.speak("b", { rate: 1, voiceId: null, onDone() {} });
    expect(SpeechMock.__calls[1].options.voice).toBe(NATHAN.id);
  });
  it("시작 감시로 다시 재생할 때 앞 재생의 늦은 콜백은 무시되고, 속도는 그대로다", async () => {
    list.mockResolvedValue([native(NATHAN)]);
    const clock = new FakeClock();
    const tts = new DeviceTts(clock);
    await flush();
    SpeechMock.speak.mockImplementationOnce((text: string, options: any) => { SpeechMock.__calls.push({ text, options }); });
    const done = jest.fn();
    tts.speak("hello", { rate: 0.75, voiceId: null, onDone: done });
    clock.advance(3000);
    expect(SpeechMock.__calls.map((c) => [c.options.voice, c.options.rate])).toEqual([[NATHAN.id, 0.75], [undefined, 0.75]]);
    SpeechMock.__calls[0].options.onDone();
    expect(done).not.toHaveBeenCalled();
    SpeechMock.__calls[1].options.onDone();
    clock.advance(60_000);
    expect([done.mock.calls.length, clock.pending(), SpeechMock.__calls.length]).toEqual([1, 0, 2]);
  });
});
