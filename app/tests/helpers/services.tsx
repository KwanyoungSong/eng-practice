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
import type { Clock } from "../../src/services/clock";
import type { Voice } from "../../src/lib/voices";
import type { ListenHandle, ListenHandlers, ListenOptions, SttEngine, TtsEngine } from "../../src/services/speech";

/** 실제 시간과 상관없이 advance(ms)로만 흐르는 시계 (iter-05 ADR-040) */
export class FakeClock implements Clock {
  private t = Date.parse("2026-12-24T03:00:00Z");
  private jobs: { at: number; cb: () => void }[] = [];
  now = () => this.t;
  after = (ms: number, cb: () => void) => {
    const job = { at: this.t + ms, cb };
    this.jobs.push(job);
    return () => { this.jobs = this.jobs.filter((j) => j !== job); };
  };
  /** 때가 된 일을 시각 순서대로 부른다. 부르는 동안 새로 걸린 일도 때가 되었으면 부른다 */
  advance(ms: number) {
    const end = this.t + ms;
    for (;;) {
      const next = this.jobs.filter((j) => j.at <= end).sort((a, b) => a.at - b.at)[0];
      if (!next) break;
      this.jobs = this.jobs.filter((j) => j !== next);
      this.t = Math.max(this.t, next.at);
      next.cb();
    }
    this.t = end;
  }
  pending = () => this.jobs.length;
}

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
  voices: Voice[] = [
    { id: "v1", name: "Samantha", language: "en-US", quality: "default" },
    { id: "v2", name: "Evan(고품질)", language: "en-US", quality: "enhanced" },
    { id: "v3", name: "Daniel", language: "en-GB", quality: "default" },
  ];
  async listVoices() { return this.voices; }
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
  // 간격과 상관없는 테스트를 위한 값. 제품 기본값 1000은 data.test 와 iter05-roleplay 가 확인한다
  await repos.settings.set("turnGapMs", 0);
  const clock = new FakeClock();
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
    nav, today: () => "2026-12-24", clock, now: () => clock.now(),
    ...over,
  };
  return { s, clock, nav, tts, stt, api, recordings, net, repos: () => s.repos, db };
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
