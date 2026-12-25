// 화면 테스트용 가짜 서비스
import React from "react";
import { render } from "@testing-library/react-native";
import { ServicesProvider, AppServices } from "../../src/services/context";
import { BundledContentSource, loadDiagnosis, loadRoutine } from "../../src/content/source";
import { freshRepos } from "./db";
import { useSettingsStore } from "../../src/state/settingsStore";
import { useLessonSession } from "../../src/state/lessonSession";
import { useConversationSession } from "../../src/state/conversationSession";
import { ROLEPLAY_TIMING } from "../../src/components/useRoleplayLoop";
import type { ListenHandle, ListenHandlers, ListenOptions, SttEngine, TtsEngine } from "../../src/services/speech";

export class FakeTts implements TtsEngine {
  spoken: { text: string; rate: number; voiceId?: string | null }[] = [];
  private done: (() => void) | null = null;
  speak(text: string, o: { rate: number; voiceId?: string | null; onStart?(): void; onDone(): void }) {
    this.spoken.push({ text, rate: o.rate, voiceId: o.voiceId });
    this.done = o.onDone;
    o.onStart?.();
  }
  stop() { this.done = null; }
  finish() { const d = this.done; this.done = null; d?.(); }
  async listVoices() { return [{ id: "v1", name: "Samantha", language: "en-US" }, { id: "v2", name: "Daniel", language: "en-GB" }]; }
}

export class FakeStt implements SttEngine {
  perm: "granted" | "denied" | "blocked" | "undetermined" = "granted";
  caps = { available: true, onDevice: true, persist: true };
  handlers: ListenHandlers | null = null;
  options: ListenOptions | undefined;
  cancelled = 0;
  requested = 0;
  listening = false;
  async permission() { return this.perm; }
  async requestPermission() { this.requested++; return this.perm; }
  async capabilities() { return this.caps; }
  listen(h: ListenHandlers, o?: ListenOptions): ListenHandle {
    this.handlers = h;
    this.options = o;
    this.listening = true;
    return {
      stop: () => { this.listening = false; },
      cancel: () => {
        if (this.handlers !== h) return;
        this.cancelled++;
        this.listening = false;
        this.handlers = null;
      },
    };
  }
  private take() { const h = this.handlers; this.handlers = null; this.listening = false; return h; }
  say(text: string, uri: string | null = "file:///cache/recordings/r.wav") { return this.take()?.onFinal(text, uri); }
  fail(code: Parameters<ListenHandlers["onError"]>[0]) { this.take()?.onError(code); }
}

export async function makeServices(over: Partial<AppServices> = {}) {
  const { db, repos } = await freshRepos();
  const nav = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };
  const tts = new FakeTts();
  const stt = new FakeStt();
  const api = { turn: jest.fn(), hint: jest.fn(), feedback: jest.fn() };
  const onlineCbs = new Set<(o: boolean) => void>();
  /** 연결 변화 알림을 보낸다 / 구독 중인 수 */
  const net = { emit: (o: boolean) => onlineCbs.forEach((cb) => cb(o)), listeners: () => onlineCbs.size };
  const recordings = { dirUri: () => "file:///cache/recordings", clear: jest.fn(() => 0), play: jest.fn(), stop: jest.fn() };
  const s: AppServices = {
    db, repos, setRepos: (r) => { s.repos = r; },
    content: new BundledContentSource(), diagnosis: loadDiagnosis(), routine: loadRoutine(),
    tts, stt, api: api as any, isOnline: async () => true, recordings,
    onOnlineChange: (cb) => { onlineCbs.add(cb); return () => void onlineCbs.delete(cb); },
    entitlements: { tier: () => "free", canUse: () => true }, openSettings: jest.fn(),
    nav, today: () => "2026-12-24", now: () => Date.now(),
    ...over,
  };
  return { s, nav, tts, stt, api, recordings, net, repos: () => s.repos, db };
}

export function resetStores() {
  ROLEPLAY_TIMING.editHoldMs = 0; // 고치기 창을 따로 보는 테스트만 값을 준다
  useSettingsStore.getState().reset();
  useLessonSession.getState().reset();
  useConversationSession.getState().reset();
}

export async function renderWith(ui: React.ReactElement, s: AppServices) {
  await useSettingsStore.getState().load(s.repos.settings);
  return render(<ServicesProvider value={s}>{ui}</ServicesProvider>);
}
