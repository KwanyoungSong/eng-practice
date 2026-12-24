// TASK-020 DeviceTts / TASK-021 DeviceStt — 음성 제공자 어댑터 (30-design §8, ADR-005)
import * as Speech from "expo-speech";
import { ExpoSpeechRecognitionModule } from "expo-speech-recognition";
import { Platform } from "react-native";

// ---------------- TTS ----------------
export interface Voice { id: string; name: string; language: string }
export interface TtsEngine {
  speak(text: string, o: { rate: number; voiceId?: string | null; onDone(): void }): void;
  stop(): void;
  listVoices(): Promise<Voice[]>;
}

/** 속도 매핑 [가정]: 0.75x → rate 0.75, 1.0x → rate 1.0 (실기기 확인 후 상수 조정) */
export const RATE_MAP: Record<string, number> = { "0.75": 0.75, "1": 1.0 };
export const mapRate = (r: number) => RATE_MAP[String(r)] ?? 1.0;

export class DeviceTts implements TtsEngine {
  private token = 0;
  speak(text: string, o: { rate: number; voiceId?: string | null; onDone(): void }) {
    const my = ++this.token;
    Speech.speak(text, {
      language: "en-US",
      rate: mapRate(o.rate),
      ...(o.voiceId ? { voice: o.voiceId } : {}),
      onDone: () => {
        if (my === this.token) o.onDone();
      },
    });
  }
  stop() {
    this.token++; // 이후 onDone 콜백 무시
    void Speech.stop();
  }
  async listVoices(): Promise<Voice[]> {
    const vs = await Speech.getAvailableVoicesAsync();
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
export interface SttEngine {
  permission(): Promise<PermissionState>;
  requestPermission(): Promise<PermissionState>;
  capabilities(): Promise<SttCapabilities>;
  listen(h: ListenHandlers, o?: { persist?: boolean; outputDirectory?: string; contextualStrings?: string[] }): { stop(): void };
}

export const SILENCE_MS = 5000; // REQ-018 무음 5초 [가정]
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
    // ADR-002 [가정]: 녹음 파일 저장은 iOS 와 Android 13(API 33)+ 에서만
    const osOk = Platform.OS === "ios" || (Platform.OS === "android" && Number(Platform.Version) >= 33);
    return { available, onDevice, persist: osOk && ExpoSpeechRecognitionModule.supportsRecording() };
  }
  listen(h: ListenHandlers, o: { persist?: boolean; outputDirectory?: string; contextualStrings?: string[] } = {}) {
    let transcript = "";
    let uri: string | null = null;
    let done = false;
    let errored = false;
    const subs: { remove(): void }[] = [];
    let silence: ReturnType<typeof setTimeout> | undefined;
    const cleanup = () => {
      clearTimeout(silence);
      clearTimeout(max);
      subs.forEach((s) => s.remove());
    };
    const stop = () => ExpoSpeechRecognitionModule.stop();
    const armSilence = () => {
      clearTimeout(silence);
      silence = setTimeout(stop, SILENCE_MS);
    };
    const max = setTimeout(stop, MAX_LISTEN_MS);
    subs.push(
      ExpoSpeechRecognitionModule.addListener("result", (e: { isFinal: boolean; results: { transcript: string }[] }) => {
        transcript = e.results[0]?.transcript ?? transcript;
        if (!e.isFinal) h.onInterim?.(transcript);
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
        done = true;
        cleanup();
        if (!errored) h.onFinal(transcript.trim(), uri);
      }),
    );
    armSilence();
    ExpoSpeechRecognitionModule.start({
      lang: "en-US",
      interimResults: true,
      requiresOnDeviceRecognition: ExpoSpeechRecognitionModule.supportsOnDeviceRecognition(),
      ...(o.contextualStrings ? { contextualStrings: o.contextualStrings } : {}),
      ...(o.persist ? { recordingOptions: { persist: true, ...(o.outputDirectory ? { outputDirectory: o.outputDirectory } : {}) } } : {}),
    });
    return { stop };
  }
}
