// 루틴 단계 → 라우트 (REQ-004 "다음 단계로 자동 이어짐")
import type { RoutineStepId } from "../content/schema";

export function routeForStep(lessonId: string, step: RoutineStepId): string {
  switch (step) {
    case "review":
      return `/review?from=routine&lesson=${lessonId}`;
    case "wrapup":
      return `/lesson/${lessonId}/done`;
    default:
      return `/lesson/${lessonId}/${step === "roleplay" ? "roleplay" : step}`;
  }
}

/** review 이후 단계는 건너뜀이 없으므로 고정 순서 (lib/routine.nextStep 과 같은 결과) */
export const NEXT_STEP: Record<RoutineStepId, RoutineStepId | null> = {
  review: "listen", listen: "shadow", shadow: "roleplay", roleplay: "feedback", feedback: "wrapup", wrapup: null,
};
