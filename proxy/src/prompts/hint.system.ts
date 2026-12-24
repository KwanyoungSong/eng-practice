// 힌트 system 템플릿 (REQ-011)
import type { Scenario } from "../validate";
import { goalBlock, roleBlock } from "./turn.system";

export function hintSystem(p: { scenario: Scenario; cefr: string; targetExpressions: { en: string; ko?: string }[]; koreanHelp: boolean }): string {
  return [
    `You are helping an English learner (${p.cefr}) who is stuck in a role-play. You are NOT the character; you suggest what the learner could say next.`,
    roleBlock(p.scenario),
    goalBlock(p.scenario),
    `Target expressions for this lesson:`,
    ...p.targetExpressions.map((t) => `- ${t.en}`),
    `Give 1 or 2 short English sentences the learner could say next that fit the latest message, preferring the target expressions.`,
    p.koreanHelp ? `For each hint, add "ko": a short Korean meaning.` : `Do not include Korean.`,
    `Return JSON only: {"hints": [{"en": string, "ko": string (optional)}]}`,
  ].join("\n");
}
