// TASK-042 복습 카드 후보 (REQ-013): 교정 + 따라 하기 almost/retry 최종 판정 문장
import type { Lesson } from "../content/schema";
import type { NewCard } from "../data/repos/review";
import type { ShadowResult } from "../state/lessonSession";
import { ko } from "../i18n/ko";
import { usableMeaning } from "./meaning";

export function cardCandidates(
  lesson: Lesson,
  corrections: { original?: string; corrected: string; natural: string; meaningKo?: string; explanationKo: string }[],
  shadowResults: Record<number, ShadowResult>,
): NewCard[] {
  const context = `${lesson.title.ko} — ${lesson.sceneKo.split(/[.。]/)[0]}`;
  /** 앞면에 정답이 보이지 않게: 쓸 수 있는 뜻 → 내 원문 → 상황 문구. 설명에는 정답 단어가 들어가므로 쓰지 않는다 (iter-04 ADR-029) */
  const front = (c: (typeof corrections)[number]) =>
    usableMeaning(c.meaningKo, c.corrected || c.natural) ?? (c.original ? ko.feedback.sayAgainNoMeaning(c.original) : ko.review.noMeaning);
  const fromCorr: NewCard[] = corrections.map((c) => ({
    frontKo: front(c),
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
