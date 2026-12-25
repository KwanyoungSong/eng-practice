// 재생용 오디오 세션 (iter-05 ADR-031, ISS-070): 무음 모드에서도 학습 음성이 나온다.
// 앱 시작 때 한 번만 정한다. 마이크를 쓰면 세션이 playAndRecord 로 바뀌는데, 그 상태도 무음 모드에서 소리가 난다.
import { setAudioModeAsync } from "expo-audio";

/** 실패를 삼킨다. 앱은 그대로 시작한다 */
export async function initPlaybackSession(): Promise<void> {
  try {
    await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: "doNotMix", allowsRecording: false });
  } catch {
    if (__DEV__) console.warn("[audio] 재생 세션을 정하지 못함");
  }
}
