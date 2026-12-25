// 화면이 쓰는 의존성 묶음. 실제 앱은 src/app/_layout.tsx 가 만들고, 테스트는 tests/helpers/services.tsx 가 가짜로 만든다.
import React, { createContext, useContext } from "react";
import type { Repos } from "../data/repos";
import type { Db } from "../data/db";
import type { ContentSource } from "../content/source";
import type { Diagnosis, Routine } from "../content/schema";
import type { SttEngine, TtsEngine } from "./speech";
import type { TutorApiClient } from "./tutorApi";
import type { Entitlements } from "./entitlements";
import type { Clock } from "./clock";

export interface Nav {
  push(path: string): void;
  replace(path: string): void;
  back(): void;
}
export interface RecordingsService {
  dirUri(): string | undefined;
  clear(): number;
  play(uri: string): void;
  /** 내 목소리 재생 멈춤. 재생 중이 아니면 아무 일도 없다 */
  stop(): void;
}
export interface AppServices {
  db: Db;
  repos: Repos;
  /** wipe 후 새 user_id 로 repos 교체 */
  setRepos(r: Repos): void;
  content: ContentSource;
  diagnosis: Diagnosis;
  routine: Routine;
  tts: TtsEngine;
  stt: SttEngine;
  api: Pick<TutorApiClient, "turn" | "hint" | "feedback">;
  isOnline(): Promise<boolean>;
  /** 연결 상태가 바뀔 때마다 부른다. 돌려준 함수로 구독을 끊는다 */
  onOnlineChange(cb: (online: boolean) => void): () => void;
  recordings: RecordingsService;
  entitlements: Entitlements;
  openSettings(): void;
  nav: Nav;
  today(): string;
  clock: Clock;
  /** clock.now() 와 같다 */
  now(): number;
}

const Ctx = createContext<AppServices | null>(null);
export const ServicesProvider = ({ value, children }: { value: AppServices; children: React.ReactNode }) => <Ctx.Provider value={value}>{children}</Ctx.Provider>;
export function useServices(): AppServices {
  const s = useContext(Ctx);
  if (!s) throw new Error("ServicesProvider missing");
  return s;
}
