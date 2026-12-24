// TASK-014 오늘의 루틴 (REQ-004)
import type { Level, Routine, RoutineStepId } from "../content/schema";

export interface PlannedStep {
  id: RoutineStepId;
  nameKo: string;
  minutes: number;
  whyKo: string;
  methodName: string;
  skipped: boolean;
}

export function planRoutine(
  routine: Routine,
  level: Level,
  reviewDueCount: number,
  override?: Partial<Record<RoutineStepId, number>>,
): PlannedStep[] {
  return routine.steps.map((s) => ({
    id: s.id,
    nameKo: s.nameKo,
    minutes: override?.[s.id] ?? routine.minutes[level][s.id],
    whyKo: s.whyKo,
    methodName: s.methodName,
    skipped: s.id === "review" && reviewDueCount === 0,
  }));
}

export function firstStep(plan: PlannedStep[]): RoutineStepId {
  return plan.find((p) => !p.skipped)!.id;
}

export function nextStep(plan: PlannedStep[], current: RoutineStepId): RoutineStepId | null {
  const i = plan.findIndex((p) => p.id === current);
  for (let k = i + 1; k < plan.length; k++) if (!plan[k].skipped) return plan[k].id;
  return null;
}

export const totalMinutes = (plan: PlannedStep[]) => plan.filter((p) => !p.skipped).reduce((a, p) => a + p.minutes, 0);
