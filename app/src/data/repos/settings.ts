// TASK-016 SettingsRepo (REQ-002, REQ-016)
import type { Db } from "../db";
import type { Level } from "../../content/schema";

export type TtsRate = 0.75 | 1.0;
/** 대화 간격 (iter-05 §5.1) */
export const TURN_GAPS = [0, 500, 1000, 1500, 2000] as const;
export type TurnGapMs = (typeof TURN_GAPS)[number];
export interface Settings {
  level: Level | null;
  /** null = 자동 (iter-05 ADR-032) */
  ttsVoiceId: string | null;
  ttsRate: TtsRate;
  subtitlesDefault: boolean;
  koreanHelp: boolean;
  inputMode: "voice" | "text";
  onboarded: boolean;
  privacyNoticeVersion: string | null;
  /** AI가 말할 준비가 된 뒤 더 쉬는 시간 (iter-05 ADR-035) */
  turnGapMs: TurnGapMs;
  /** 튜토리얼을 보여 줄 차례 (iter-05 ADR-034). 행이 없는 기존 사용자는 false */
  tutorialPending: boolean;
}

/** 레벨별 기본값 (30-design §5.1 Level) */
export function levelDefaults(level: Level | null): Pick<Settings, "ttsRate" | "koreanHelp"> {
  return { ttsRate: level === "BEG" ? 0.75 : 1.0, koreanHelp: level !== "ADV" };
}

export const DEFAULT_SETTINGS: Settings = {
  level: null,
  ttsVoiceId: null,
  ...levelDefaults(null),
  subtitlesDefault: true,
  inputMode: "voice",
  onboarded: false,
  privacyNoticeVersion: null,
  turnGapMs: 1000,
  tutorialPending: false,
};

const enc = (k: keyof Settings, v: Settings[keyof Settings]): string | null => {
  if (v === null) return null;
  if (k === "subtitlesDefault" || k === "koreanHelp") return v ? "on" : "off";
  if (k === "onboarded" || k === "tutorialPending") return v ? "true" : "false";
  return String(v);
};
const dec = (k: keyof Settings, s: string): unknown => {
  if (k === "subtitlesDefault" || k === "koreanHelp") return s === "on";
  if (k === "onboarded" || k === "tutorialPending") return s === "true";
  if (k === "turnGapMs") return TURN_GAPS.find((g) => String(g) === s) ?? DEFAULT_SETTINGS.turnGapMs;
  if (k === "ttsRate") return Number(s) === 0.75 ? 0.75 : 1.0;
  return s;
};

export class SettingsRepo {
  constructor(private db: Db, private userId: string) {}

  async getAll(): Promise<Settings> {
    const rows = await this.db.getAllAsync<{ key: string; value: string }>("SELECT key, value FROM setting WHERE user_id = ?", [this.userId]);
    const out: Settings = { ...DEFAULT_SETTINGS };
    const stored = new Map(rows.map((r) => [r.key, r.value]));
    if (stored.has("level")) Object.assign(out, levelDefaults(stored.get("level") as Level));
    for (const [k, v] of stored) if (k in out) (out as any)[k] = dec(k as keyof Settings, v);
    return out;
  }

  /** ttsRate·koreanHelp는 현재 레벨 기본값과 다르게 고른 값만 저장한다. 같으면 행을 지워 다시 레벨을 따라간다 (iter-02 ADR-015) */
  async set<K extends keyof Settings>(key: K, value: Settings[K]): Promise<void> {
    const followsLevel =
      (key === "ttsRate" || key === "koreanHelp") && (levelDefaults(await this.storedLevel()) as Partial<Settings>)[key] === value;
    const v = followsLevel ? null : enc(key, value);
    if (v === null) await this.db.runAsync("DELETE FROM setting WHERE user_id = ? AND key = ?", [this.userId, key]);
    else
      await this.db.runAsync(
        "INSERT INTO setting (user_id, key, value) VALUES (?, ?, ?) ON CONFLICT(user_id, key) DO UPDATE SET value = excluded.value",
        [this.userId, key, v],
      );
  }

  /** 레벨만 쓴다. 기본 속도·한국어 설명은 직접 고른 값이 없으면 새 레벨 기본값을 따른다 (REQ-002, ADR-015) */
  async setLevel(level: Level): Promise<void> {
    await this.set("level", level);
  }

  private async storedLevel(): Promise<Level | null> {
    const row = await this.db.getFirstAsync<{ value: string }>("SELECT value FROM setting WHERE user_id = ? AND key = 'level'", [this.userId]);
    return (row?.value as Level | undefined) ?? null;
  }
}
