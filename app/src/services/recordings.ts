// TASK-022 녹음 파일 수명 (REQ-006 내 목소리 듣기, NFR-05b): cacheDirectory/recordings/, 레슨 이탈·앱 시작 시 삭제
import { Directory, Paths } from "expo-file-system";
import { createAudioPlayer } from "expo-audio";

export const RECORDINGS_SUBDIR = "recordings";

export function recordingsDir(): Directory {
  const d = new Directory(Paths.cache, RECORDINGS_SUBDIR);
  if (!d.exists) d.create({ intermediates: true, idempotent: true });
  return d;
}

/** 녹음 폴더 전체 삭제. 삭제한 항목 수 반환 */
export function clearRecordings(): number {
  const d = new Directory(Paths.cache, RECORDINGS_SUBDIR);
  if (!d.exists) return 0;
  const n = d.list().length;
  d.delete();
  return n;
}

/** 삭제를 시도하고 실패는 삼킨다. 못 지운 녹음은 다음 앱 시작 때 다시 지운다 (iter-04 §8.2) */
export function clearQuietly(clear: () => number): void {
  try {
    clear();
  } catch {
    // 앱 시작·이동·요약을 막지 않는다. 오류 내용은 남기지 않는다 (NFR-05)
  }
}

let player: ReturnType<typeof createAudioPlayer> | null = null;
export function playRecording(uri: string) {
  player?.remove();
  player = createAudioPlayer({ uri });
  player.play();
}
export function stopRecordingPlayback() {
  player?.remove();
  player = null;
}
