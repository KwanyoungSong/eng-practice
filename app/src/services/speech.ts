// DeviceTts / DeviceStt — 음성 제공자 어댑터 (30-design §8, ADR-005 / iter-02 §8.1, ADR-012)
// Android 분기는 범위 밖(ISS-001), 검증 안 함. 구조만 남겨 둔다 (ADR-016).
import * as Speech from "expo-speech";
import { ExpoSpeechRecognitionModule } from "expo-speech-recognition";
import { Platform } from "react-native";
import { basicTokens } from "../lib/compare/normalize";

// ---------------- TTS ----------------
export interface Voice { id: string; name: string; language: string }
export interface TtsEngine {
  /** onDone은 정상 완료·중단·오류·타임아웃 중 무엇이든 정확히 1회. stop()을 부른 뒤에는 호출되지 않는다 */
  speak(text: string, o: { rate: number; voiceId?: string | null; onStart?(): void; onDone(): void }): void;
  stop(): void;
  listVoices(): Promise<Voice[]>;
}

/** 속도 매핑 [가정]: 0.75x → rate 0.75, 1.0x → rate 1.0 (실기기 확인 후 상수 조정) */
export const RATE_MAP: Record<string, number> = { "0.75": 0.75, "1": 1.0 };
export const mapRate = (r: number) => RATE_MAP[String(r)] ?? 1.0;

/** 재생이 끝났다는 신호가 오지 않을 때의 안전 타임아웃 [가정] (iter-02 §8.1) */
export const ttsTimeoutMs = (text: string, rate: number) => 4000 + (text.split(/\s+/).filter(Boolean).length * 600) / mapRate(rate);

export class DeviceTts implements TtsEngine {
  private token = 0;
  /** 재생 중인 문장의 정리 함수 (없으면 재생 중 아님) */
  private active: (() => void) | null = null;
  /** 기기 음성 ID 목록. 아직 못 읽었으면 null */
  private voiceIds: Set<string> | null = null;
  constructor() {
    this.readVoices().catch(() => {}); // 못 읽으면 음성 ID를 그대로 넘긴다 (타임아웃이 보호)
  }
  speak(text: string, o: { rate: number; voiceId?: string | null; onStart?(): void; onDone(): void }) {
    if (this.active) this.stop(); // iOS는 재생을 줄 세우므로 앞 문장을 먼저 끊는다
    const my = ++this.token;
    const finish = () => {
      if (my !== this.token || !this.active) return;
      this.active();
      this.active = null;
      o.onDone();
    };
    const timer = setTimeout(() => {
      if (my !== this.token) return;
      void Speech.stop();
      finish();
    }, ttsTimeoutMs(text, o.rate));
    this.active = () => clearTimeout(timer);
    const voice = o.voiceId && (!this.voiceIds || this.voiceIds.has(o.voiceId)) ? o.voiceId : null;
    Speech.speak(text, {
      language: "en-US",
      rate: mapRate(o.rate),
      ...(voice ? { voice } : {}),
      onStart: () => {
        if (my === this.token) o.onStart?.();
      },
      onDone: finish,
      onStopped: finish,
      onError: finish,
    });
  }
  stop() {
    this.token++; // 이후 콜백 무시
    this.active?.();
    this.active = null;
    void Speech.stop();
  }
  private async readVoices() {
    const vs = await Speech.getAvailableVoicesAsync();
    if (vs.length) this.voiceIds = new Set(vs.map((v) => v.identifier));
    return vs;
  }
  async listVoices(): Promise<Voice[]> {
    const vs = await this.readVoices();
    return vs.filter((v) => /^en[-_]/i.test(v.language)).map((v) => ({ id: v.identifier, name: v.name, language: v.language }));
  }
}

/** 줄 단위 순차 재생 (REQ-005). stop() 시 다음 줄·콜백 중단 */
export function playQueue(
  tts: TtsEngine,
  lines: string[],
  o: { rate: number; voiceId?: string | null; startAt?: number; onLine(i: number): void; onDone(): void },
): { stop(): void } {
  let stopped = false;
  const play = (i: number) => {
    if (stopped) return;
    if (i >= lines.length) {
      o.onDone();
      return;
    }
    o.onLine(i);
    tts.speak(lines[i], { rate: o.rate, voiceId: o.voiceId, onDone: () => play(i + 1) });
  };
  play(o.startAt ?? 0);
  return {
    stop() {
      stopped = true;
      tts.stop();
    },
  };
}

// ---------------- STT ----------------
export type SttErrorCode = "PERMISSION_DENIED" | "NOT_SUPPORTED" | "NO_SPEECH" | "NETWORK" | "UNKNOWN";
export interface SttCapabilities { available: boolean; onDevice: boolean; persist: boolean }
export type PermissionState = "granted" | "denied" | "blocked" | "undetermined";
export interface ListenHandlers {
  onInterim?(text: string): void;
  /** 최종 인식 결과 (빈 문자열 가능 = 다시 말해 주세요) */
  onFinal(text: string, recordingUri: string | null): void;
  onError(code: SttErrorCode): void;
}
export interface ListenOptions { persist?: boolean; outputDirectory?: string; contextualStrings?: string[]; endSilenceMs?: number }
export interface ListenHandle {
  /** 말하기 끝 → onFinal */
  stop(): void;
  /** 버리기 → 이후 어떤 콜백도 없음 */
  cancel(): void;
}
export interface SttEngine {
  permission(): Promise<PermissionState>;
  requestPermission(): Promise<PermissionState>;
  capabilities(): Promise<SttCapabilities>;
  listen(h: ListenHandlers, o?: ListenOptions): ListenHandle;
}

/** 인식 종료를 앱이 정한다 (iOS 18은 짧게 쉬기만 해도 끝낸다). 실기기에서 문제가 있으면 false 로 되돌린다 (ADR-012) */
export const STT_CONTINUOUS = true;
export const SILENCE_MS = 5000; // REQ-018 무음 5초 [가정]
/** 역할극·복습·다시 말해 보기: 말한 뒤 무음 [가정] */
export const VOICE_END_SILENCE_MS = 3000;
export const MAX_LISTEN_MS = 60000; // REQ-018 최대 60초

export function mapSttError(code: string): SttErrorCode | null {
  switch (code) {
    case "aborted":
      return null;
    case "not-allowed":
      return "PERMISSION_DENIED";
    case "service-not-allowed":
    case "language-not-supported":
      return "NOT_SUPPORTED";
    case "no-speech":
    case "speech-timeout":
      return "NO_SPEECH";
    case "network":
      return "NETWORK";
    default:
      return "UNKNOWN";
  }
}

const toPerm = (p: { granted: boolean; canAskAgain?: boolean; status?: string }): PermissionState =>
  p.granted ? "granted" : p.status === "undetermined" ? "undetermined" : p.canAskAgain === false ? "blocked" : "denied";

export class DeviceStt implements SttEngine {
  async permission() {
    return toPerm(await ExpoSpeechRecognitionModule.getPermissionsAsync());
  }
  async requestPermission() {
    return toPerm(await ExpoSpeechRecognitionModule.requestPermissionsAsync());
  }
  async capabilities(): Promise<SttCapabilities> {
    const available = ExpoSpeechRecognitionModule.isRecognitionAvailable();
    const onDevice = ExpoSpeechRecognitionModule.supportsOnDeviceRecognition();
    // ADR-002 [가정]: 녹음 파일 저장은 iOS 와 Android 13(API 33)+ 에서만. Android는 범위 밖(ISS-001), 검증 안 함
    const osOk = Platform.OS === "ios" || (Platform.OS === "android" && Number(Platform.Version) >= 33);
    return { available, onDevice, persist: osOk && ExpoSpeechRecognitionModule.supportsRecording() };
  }
  listen(h: ListenHandlers, o: ListenOptions = {}): ListenHandle {
    /** 확정된 조각들 + 진행 중인 조각 (연속 인식은 결과를 나눠 준다) */
    const chunks: string[] = [];
    let interim = "";
    let uri: string | null = null;
    let done = false;
    let errored = false;
    const subs: { remove(): void }[] = [];
    let silence: ReturnType<typeof setTimeout> | undefined;
    const sameWords = (a: string, b: string) => basicTokens(a).join(" ") === basicTokens(b).join(" ");
    const text = () => [...chunks, interim].join(" ").replace(/\s+/g, " ").trim();
    const finish = () => {
      done = true;
      clearTimeout(silence);
      clearTimeout(max);
      subs.forEach((s) => s.remove());
    };
    const stop = () => {
      if (!done) ExpoSpeechRecognitionModule.stop();
    };
    const armSilence = () => {
      clearTimeout(silence);
      silence = setTimeout(stop, text() ? o.endSilenceMs ?? SILENCE_MS : SILENCE_MS);
    };
    const max = setTimeout(stop, MAX_LISTEN_MS);
    subs.push(
      ExpoSpeechRecognitionModule.addListener("result", (e: { isFinal: boolean; results: { transcript: string }[] }) => {
        const t = (e.results[0]?.transcript ?? "").trim();
        if (e.isFinal) {
          // 방금 추가한 조각과 같은 final 이 또 오면 무시
          if (t && !(chunks.length && sameWords(chunks[chunks.length - 1], t))) chunks.push(t);
          if (t) interim = "";
        } else if (t) {
          interim = t;
          h.onInterim?.(text());
        }
        armSilence();
      }),
      ExpoSpeechRecognitionModule.addListener("audioend", (e: { uri: string | null }) => {
        uri = e?.uri ?? uri;
      }),
      ExpoSpeechRecognitionModule.addListener("error", (e: { error: string }) => {
        const c = mapSttError(e.error);
        if (c === "NO_SPEECH") return; // end 에서 빈 결과로 처리
        if (c) {
          errored = true;
          h.onError(c);
        }
      }),
      ExpoSpeechRecognitionModule.addListener("end", () => {
        if (done) return;
        finish();
        if (!errored) h.onFinal(text(), uri);
      }),
    );
    armSilence();
    ExpoSpeechRecognitionModule.start({
      lang: "en-US",
      interimResults: true,
      continuous: STT_CONTINUOUS,
      requiresOnDeviceRecognition: ExpoSpeechRecognitionModule.supportsOnDeviceRecognition(),
      // mode 기본값(measurement)은 TTS 음량을 낮출 수 있어 default 로 둔다 [가정] (ADR-012)
      iosCategory: { category: "playAndRecord", categoryOptions: ["defaultToSpeaker", "allowBluetooth"], mode: "default" },
      ...(o.contextualStrings ? { contextualStrings: o.contextualStrings } : {}),
      ...(o.persist ? { recordingOptions: { persist: true, ...(o.outputDirectory ? { outputDirectory: o.outputDirectory } : {}) } } : {}),
    });
    return {
      stop,
      cancel() {
        if (done) return;
        finish();
        ExpoSpeechRecognitionModule.abort();
      },
    };
  }
}
