// 설정 캐시 (영구값은 SettingsRepo). 화면 간 공유
import { create } from "zustand";
import { DEFAULT_SETTINGS, Settings, SettingsRepo } from "../data/repos/settings";
import type { Level } from "../content/schema";

interface SettingsState {
  settings: Settings;
  loaded: boolean;
  /** 홈 상황 탭 마지막 선택 (zustand 세션 값, [가정] 16) */
  situation: "BIZ" | "DAY" | "TRV";
  load(repo: SettingsRepo): Promise<Settings>;
  update<K extends keyof Settings>(repo: SettingsRepo, key: K, value: Settings[K]): Promise<void>;
  setLevel(repo: SettingsRepo, level: Level): Promise<void>;
  setSituation(s: "BIZ" | "DAY" | "TRV"): void;
  reset(): void;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  loaded: false,
  situation: "TRV",
  load: async (repo) => {
    const settings = await repo.getAll();
    set({ settings, loaded: true });
    return settings;
  },
  update: async (repo, key, value) => {
    await repo.set(key, value);
    set({ settings: { ...get().settings, [key]: value } });
  },
  setLevel: async (repo, level) => {
    await repo.setLevel(level);
    await get().load(repo);
  },
  setSituation: (situation) => set({ situation }),
  reset: () => set({ settings: DEFAULT_SETTINGS, loaded: false, situation: "TRV" }),
}));
