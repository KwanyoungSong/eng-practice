// TASK-042 복습 카드 후보 (REQ-013): 교정 + 따라 하기 almost/retry 최종 판정 문장
import type { Lesson } from "../content/schema";
import type { NewCard } from "../data/repos/review";
import type { ShadowResult } from "../state/lessonSession";

export function cardCandidates(
  lesson: Lesson,
  corrections: { corrected: string; natural: string; meaningKo?: string; explanationKo: string }[],
  shadowResults: Record<number, ShadowResult>,
): NewCard[] {
  const context = `${lesson.title.ko} — ${lesson.sceneKo.split(/[.。]/)[0]}`;
  const fromCorr: NewCard[] = corrections.map((c) => ({
    frontKo: c.meaningKo || c.explanationKo, // [가정] 14: 앞면 = LLM meaningKo
    contextKo: context,
    backEn: c.corrected || c.natural,
    sourceType: "correction",
    sourceLessonId: lesson.id,
  }));
  const fromShadow: NewCard[] = Object.entries(shadowResults)
    .filter(([, r]) => r.verdict !== "pass") // 최종(마지막) 판정 기준
    .map(([i]) => lesson.shadowing[Number(i)])
    .filter(Boolean)
    .map((it) => ({ frontKo: it.ko, contextKo: context, backEn: it.en, sourceType: "shadowing", sourceLessonId: lesson.id }));
  return [...fromCorr, ...fromShadow];
}
