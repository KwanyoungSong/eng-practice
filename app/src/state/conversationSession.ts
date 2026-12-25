// TASK-019 conversationSession: 대화 턴과 상태 머신 (REQ-008, REQ-019 자막 보존)
import { create } from "zustand";
import type { InputMode } from "../data/repos/conversation";

export type ConvStatus = "idle" | "listening" | "sending" | "speaking" | "error" | "ended";

/** 허용 전이 (그 외는 무시) */
export const TRANSITIONS: Record<ConvStatus, ConvStatus[]> = {
  idle: ["speaking", "listening", "sending", "ended"],
  speaking: ["idle", "ended"],
  listening: ["idle", "sending", "error", "ended"],
  sending: ["speaking", "idle", "error", "ended"],
  error: ["idle", "sending", "ended"],
  ended: [],
};

export interface Line { speaker: "ai" | "user"; text: string; inputMode?: InputMode; sttRaw?: string | null }
export interface ConvError { code: string; message: string; retryable: boolean }

export interface ConversationSessionState {
  status: ConvStatus;
  lines: Line[];
  /** 사용자 턴 수 (turnIndex 기준) */
  turns: number;
  hintsUsed: number;
  clarificationStreak: number;
  error: ConvError | null;
  /** 전송 실패 시 재시도할 사용자 문장 */
  pending: Line | null;
  transition(to: ConvStatus): boolean;
  addLine(l: Line): void;
  /** 확정 전 사용자 발화 회수 (고치기) */
  revokeLastUser(): void;
  setPending(l: Line | null): void;
  fail(e: ConvError): void;
  useHint(): void;
  noteClarification(clarification: boolean): void;
  reset(): void;
}

const initial = { status: "idle" as ConvStatus, lines: [] as Line[], turns: 0, hintsUsed: 0, clarificationStreak: 0, error: null, pending: null };

export const useConversationSession = create<ConversationSessionState>((set, get) => ({
  ...initial,
  transition: (to) => {
    const from = get().status;
    if (!TRANSITIONS[from].includes(to)) return false;
    set({ status: to, ...(to !== "error" ? { error: null } : {}) });
    return true;
  },
  addLine: (l) => set((s) => ({ lines: [...s.lines, l], turns: s.turns + (l.speaker === "user" ? 1 : 0) })),
  revokeLastUser: () =>
    set((s) => (s.lines[s.lines.length - 1]?.speaker === "user" ? { lines: s.lines.slice(0, -1), turns: s.turns - 1, pending: null } : {})),
  setPending: (pending) => set({ pending }),
  fail: (error) => {
    if (get().transition("error")) set({ error });
  },
  useHint: () => set((s) => ({ hintsUsed: s.hintsUsed + 1 })),
  noteClarification: (c) => set((s) => ({ clarificationStreak: c ? s.clarificationStreak + 1 : 0 })),
  reset: () => set({ ...initial }),
}));
