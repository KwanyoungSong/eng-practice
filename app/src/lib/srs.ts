// TASK-013 간격 반복 (REQ-014, 30-design §5.2)
import { addDays } from "./date";
import { THRESHOLDS } from "./compare/align";

export const INTERVALS = [1, 3, 7, 14, 30] as const;
export const MAX_STEP = INTERVALS.length - 1;

export interface SrsState {
  intervalStep: number; // 0..4
  nextReviewDate: string; // YYYY-MM-DD
}

/** 카드 생성: step 0, 다음 복습 = 내일 */
export function initialSrs(today: string): SrsState {
  return { intervalStep: 0, nextReviewDate: addDays(today, 1) };
}

/**
 * 복습 결과 적용. 성공(일치율 ≥80) → step+1(상한 4), next = today + INTERVALS[새 step]; 실패 → step 0, next = 내일.
 * 생성 직후(step 0) 첫 성공은 3일 뒤 → 1→3→7→14→30. [가정] 30일 단계 성공 시 30일 유지.
 */
export function applyReview(state: SrsState, score: number, today: string): SrsState & { success: boolean } {
  const success = score >= THRESHOLDS.pass;
  if (!success) return { intervalStep: 0, nextReviewDate: addDays(today, 1), success };
  const step = Math.min(state.intervalStep + 1, MAX_STEP);
  return { intervalStep: step, nextReviewDate: addDays(today, INTERVALS[step]), success };
}

export const isDue = (s: SrsState, today: string) => s.nextReviewDate <= today;
