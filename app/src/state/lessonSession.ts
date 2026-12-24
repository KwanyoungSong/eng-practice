// TASK-019 lessonSession: 진행 중 레슨 세션 (ADR-003 zustand, 영구 저장 안 함)
import { create } from "zustand";
import type { RoutineStepId } from "../content/schema";
import type { Verdict } from "../lib/compare/align";
import type { FeedbackData } from "../data/repos/conversation";
import type { TtsRate } from "../data/repos/settings";

export interface ShadowResult { score: number; verdict: Verdict; bestScore: number; recognized: string }

export interface LessonSessionState {
  lessonId: string | null;
  step: RoutineStepId | null;
  /** 레슨 안에서 유지되는 재생 속도 (REQ-007) */
  rate: TtsRate;
  shadowResults: Record<number, ShadowResult>;
  /** 녹음 파일 경로 — 세션에만 (NFR-05b) */
  recordingUris: string[];
  conversationId: string | null;
  feedback: FeedbackData | null;
  startedAtMs: number | null;
  /** 앱 백그라운드 시간 (학습 시간에서 뺀다, 30-design §5.2) */
  pausedMs: number;
  bgSinceMs: number | null;
  pause(now?: number): void;
  resume(now?: number): void;
  /** 진입~지금까지 학습 시간(초), 백그라운드 제외 */
  elapsedSeconds(now?: number): number;
  start(lessonId: string, rate: TtsRate, now?: number): void;
  setStep(step: RoutineStepId): void;
  setRate(rate: TtsRate): void;
  setShadowResult(index: number, r: { score: number; verdict: Verdict; recognized: string }): void;
  addRecording(uri: string): void;
  setConversation(id: string | null): void;
  setFeedback(f: FeedbackData | null): void;
  reset(): void;
}

const initial = {
  lessonId: null, step: null, rate: 1.0 as TtsRate, shadowResults: {}, recordingUris: [], conversationId: null, feedback: null, startedAtMs: null, pausedMs: 0, bgSinceMs: null as number | null,
};

export const useLessonSession = create<LessonSessionState>((set, get) => ({
  ...initial,
  pause: (now = Date.now()) => {
    if (get().startedAtMs !== null && get().bgSinceMs === null) set({ bgSinceMs: now });
  },
  resume: (now = Date.now()) => {
    const b = get().bgSinceMs;
    if (b !== null) set({ bgSinceMs: null, pausedMs: get().pausedMs + (now - b) });
  },
  elapsedSeconds: (now = Date.now()) => {
    const st = get();
    if (st.startedAtMs === null) return 0;
    const bg = st.bgSinceMs !== null ? now - st.bgSinceMs : 0;
    return Math.max(0, Math.round((now - st.startedAtMs - st.pausedMs - bg) / 1000));
  },
  start: (lessonId, rate, now = Date.now()) => set({ ...initial, lessonId, rate, startedAtMs: now }),
  setStep: (step) => set({ step }),
  setRate: (rate) => set({ rate }),
  setShadowResult: (index, r) =>
    set((s) => ({
      shadowResults: { ...s.shadowResults, [index]: { ...r, bestScore: Math.max(r.score, s.shadowResults[index]?.bestScore ?? 0) } },
    })),
  addRecording: (uri) => set((s) => ({ recordingUris: [...s.recordingUris, uri] })),
  setConversation: (conversationId) => set({ conversationId }),
  setFeedback: (feedback) => set({ feedback }),
  reset: () => set({ ...initial }),
}));
