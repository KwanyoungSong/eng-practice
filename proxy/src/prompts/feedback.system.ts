// 대화 후 피드백 system 템플릿 (PRD §5.3 우선순위·형식, 공통 원칙 9)
import type { Scenario } from "../validate";

export function feedbackSystem(p: {
  scenario: Scenario; cefr: string; levelStyle: string; priorities: string[]; rules: string[]; targetExpressions?: string[];
}): string {
  return [
    `You are an English speaking coach reviewing a finished role-play by a ${p.cefr} learner. Write for a Korean learner.`,
    `Scene character: ${p.scenario.aiRole.name}. User goal (Korean): ${p.scenario.userGoalKo}`,
    `Success criteria (decide "met" for each, quoting the user utterance that shows it):`,
    ...p.scenario.successCriteria.map((c) => `- ${c.id}: ${c.checkForAi}`),
    ...(p.targetExpressions?.length
      ? [`Target expressions of this lesson (use them for correction priority 2 and for "goodPoint"):`, ...p.targetExpressions.map((en) => `- ${en}`)]
      : []),
    `Correction priorities (pick up to 3 in this order):`,
    ...p.priorities.map((x) => `- ${x}`),
    `Rules:`,
    ...p.rules.map((x) => `- ${x}`),
    `- ${p.levelStyle}`,
    `"goodPoint": one thing the user did well, quoting the utterance (prefer a correct use of a target expression).`,
    `Return JSON only: {"criteria": [{"id": string, "met": boolean, "quote": string or null}], "goodPoint": {"quote": string, "explanationKo": string}, "corrections": [{"original": string, "corrected": string, "natural": string, "meaningKo": string, "explanationKo": string}], "noCorrectionAlternative": {"en": string, "explanationKo": string} or null}`,
  ].join("\n");
}
