// 실기기용 서비스 조립 (_layout.tsx 에서 1회). 테스트는 tests/helpers/services.tsx 의 가짜를 쓴다.
import { Linking } from "react-native";
import { openAppDb } from "../data/db";
import { openRepos, Repos } from "../data/repos";
import { BundledContentSource, loadDiagnosis, loadRoutine } from "../content/source";
import { DeviceStt, DeviceTts } from "./speech";
import { defaultIsOnline, TutorApiClient, watchOnline } from "./tutorApi";
import { clearQuietly, clearRecordings, playRecording, recordingsDir, stopRecordingPlayback } from "./recordings";
import { FreeEntitlements } from "./entitlements";
import { realClock } from "./clock";
import { initPlaybackSession } from "./audioSession";
import { localDay } from "../lib/date";
import type { AppServices, Nav } from "./context";

/** 앱 토큰·프록시 주소는 비밀이 아니다 (30-design ADR-004). 실제 값은 app/.env (커밋 금지) */
export const PROXY_URL = process.env.EXPO_PUBLIC_PROXY_URL ?? "";
export const APP_TOKEN = process.env.EXPO_PUBLIC_APP_TOKEN ?? "";

export async function createServices(nav: Nav): Promise<AppServices> {
  void initPlaybackSession(); // 첫 소리보다 먼저. 기다리지 않는다 (iter-05 ADR-031)
  const db = await openAppDb();
  let repos: Repos = await openRepos(db);
  clearQuietly(clearRecordings); // NFR-05b: 시작 시 남은 녹음 삭제 (비정상 종료 대비)
  const s: AppServices = {
    db,
    get repos() {
      return repos;
    },
    setRepos(r) {
      repos = r;
    },
    content: new BundledContentSource(),
    diagnosis: loadDiagnosis(),
    routine: loadRoutine(),
    tts: new DeviceTts(realClock),
    stt: new DeviceStt(),
    api: new TutorApiClient({ baseUrl: PROXY_URL, appToken: APP_TOKEN }),
    isOnline: defaultIsOnline,
    onOnlineChange: watchOnline,
    recordings: { dirUri: () => recordingsDir().uri, clear: clearRecordings, play: playRecording, stop: stopRecordingPlayback },
    entitlements: FreeEntitlements,
    openSettings: () => void Linking.openSettings(),
    nav,
    today: () => localDay(),
    clock: realClock,
    now: () => realClock.now(),
  } as AppServices;
  return s;
}
