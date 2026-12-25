// 영어 음성 고르기 (iter-05 ADR-032, 30-design §5.3). 순수 함수.
// iOS expo-speech 는 프리미엄도 "Default"로 알려 주므로 음질은 ID 로 판정한다.
export type VoiceQuality = "premium" | "enhanced" | "default";
export interface Voice { id: string; name: string; language: string; quality: VoiceQuality }

const RANK: Record<VoiceQuality, number> = { premium: 0, enhanced: 1, default: 2 };
/** 효과음 같은 장난 음성과 로봇 음성 */
const NOVELTY = ["com.apple.speech.synthesis.voice.", "com.apple.eloquence."];

export function voiceQuality(id: string, reported?: string): VoiceQuality {
  if (id.includes(".premium.")) return "premium";
  if (id.includes(".enhanced.") || reported === "Enhanced") return "enhanced";
  return "default";
}

/** 설정 목록: en-US 만, 장난 음성 제외, 프리미엄 → 고품질 → 기본, 같은 음질은 이름순 */
export function selectableVoices(all: Voice[]): Voice[] {
  return all
    .filter((v) => /^en[-_]us$/i.test(v.language) && !NOVELTY.some((p) => v.id.startsWith(p)))
    .sort((a, b) => RANK[a.quality] - RANK[b.quality] || compare(a.name, b.name) || compare(a.id, b.id));
}
/** 기기 언어 설정과 상관없이 늘 같은 순서 */
const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** 재생할 음성. chosenId 가 null 이거나 지워졌으면 "자동". undefined = 지정하지 않음 (시스템 기본 음성) */
export function resolveVoice(all: Voice[], chosenId: string | null): string | undefined {
  const list = selectableVoices(all);
  if (chosenId && list.some((v) => v.id === chosenId)) return chosenId;
  return list.find((v) => v.quality !== "default")?.id;
}

/** "Nathan(고품질)" → "Nathan". 음질을 따로 붙이므로 두 번 나오지 않게 한다 */
export const voiceName = (name: string) => name.replace(/\s*[(（][^()（）]*[)）]\s*$/, "").trim() || name;
