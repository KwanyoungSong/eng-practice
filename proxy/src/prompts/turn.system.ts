// 대화 턴 system 템플릿 (30-design §7 구성 순서 ①~⑦). 로직 없이 문자열만 조립한다.
import type { Scenario } from "../validate";

export interface LevelRules {
  cefr: string; vocab: string; maxSentences: number | null; maxWordsPerSentence: number | null; maxWordsPerTurn: number | null;
  questionStyle: string; obstacles: string; recastPolicy: string; koreanPolicy: string;
}

export function lengthRule(l: LevelRules): string {
  const parts: string[] = [];
  if (l.maxSentences) parts.push(`at most ${l.maxSentences} sentences per turn`);
  if (l.maxWordsPerSentence) parts.push(`at most ${l.maxWordsPerSentence} words per sentence`);
  if (l.maxWordsPerTurn) parts.push(`at most ${l.maxWordsPerTurn} words per turn`);
  return parts.length ? `Length: ${parts.join(", ")}.` : "";
}

export function roleBlock(s: Scenario): string {
  return [
    `# 1. Your role`,
    `You are ${s.aiRole.name}. ${s.aiRole.descriptionEn ?? ""}`.trim(),
    `Role description (written in Korean; follow it exactly): ${s.aiRole.descriptionKo}`,
    s.setting ? `Setting: ${s.setting}.` : "",
  ].filter(Boolean).join("\n");
}

export function goalBlock(s: Scenario): string {
  return [
    `# 3. The user's goal (do NOT say these lines for the user)`,
    `User goal (Korean): ${s.userGoalKo}`,
    `Success criteria:`,
    ...s.successCriteria.map((c) => `- ${c.id}: ${c.checkForAi}`),
  ].join("\n");
}

export function turnSystem(p: { scenario: Scenario; level: LevelRules; common: string[]; lastTurn: boolean; maxTurns: number }): string {
  const { scenario: s, level: l } = p;
  return [
    roleBlock(s),
    `# 2. Scene rules`,
    ...s.aiRules.map((r) => `- ${r}`),
    goalBlock(s),
    `# 4. Level rules (${l.cefr})`,
    `- ${l.vocab}`,
    `- ${lengthRule(l)}`,
    `- ${l.questionStyle}`,
    `- ${l.obstacles}`,
    `- ${l.recastPolicy}`,
    `- ${l.koreanPolicy}`,
    `# 5. Common principles`,
    ...p.common,
    `# 6. Output format`,
    `Return JSON only: {"reply": string (your next line, English only), "shouldEnd": boolean (true only when all success criteria are met and you said goodbye, or this is the final turn), "clarification": boolean (true if you asked the user to repeat or clarify), "sayThis": string or null}.`,
    p.lastTurn
      ? `# 7. Final turn\nThis is turn ${p.maxTurns}, the last turn. Wrap up the conversation in this reply using this line or a natural variation of it: "${s.closingPrompt}", and set "shouldEnd" to true.`
      : "",
  ].filter(Boolean).join("\n");
}
