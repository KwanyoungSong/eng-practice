// 대화 턴 system 템플릿 (30-design §7 구성 순서 ①~⑦). 로직 없이 문자열만 조립한다.
import type { Scenario } from "../validate";
import type { TurnPhase } from "./phase";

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

/** 12턴 전에 끝낼 때도 질문 없이 (iter-03 30-design §7, ADR-022). 앞줄은 레벨 규칙의 "질문 1개"보다 우선함을 알린다 (iter-04 §7) */
const EARLY_END = `The next rule overrides every rule above about asking questions.\nIf you end the conversation in this reply ("shouldEnd": true), say only a short goodbye with no question.`;

/** 고칠 표현을 먼저 정하게 하는 절 (iter-05 30-design §7.1). 측정 문장 R1~R4 와 그 답은 예시에 넣지 않는다 (PRD §3.2) */
const RECAST_CHECK = [
  `Recast check (do this before you write "reply"):`,
  `- Look at the user's last message. If it has a grammar or word error that the level rules above tell you to recast, write the short corrected phrase in "recast". If not, set "recast" to null.`,
  `- If "recast" is not null, "reply" MUST contain that corrected phrase, worked naturally into what your character says. A reply that only reacts to the meaning is not enough.`,
  `- Never say that the user made a mistake and never explain grammar.`,
  `- Examples:`,
  `  User: "I am waiting since 30 minutes." -> recast: "waiting for 30 minutes", reply: "You've been waiting for 30 minutes? I'm so sorry about that."`,
  `  User: "My friend don't eat meat." -> recast: "doesn't eat meat", reply: "Oh, your friend doesn't eat meat? We have a few vegetarian dishes."`,
  `  User: "I forgot bring my ticket." -> recast: "forgot to bring your ticket", reply: "You forgot to bring your ticket? No problem, I can look it up."`,
].join("\n");

/** ⑦ 턴 단계 절 (iter-02 §7.2, iter-03 §7 문구 그대로) */
export function phaseBlock(phase: TurnPhase, n: number, max: number, closingPrompt: string): string {
  switch (phase) {
    case "open":
      return [`# 7. Turn status`, `This is turn ${n} of ${max}. Keep the scene going unless all success criteria are already met.`, EARLY_END].join("\n");
    case "closing":
      return [
        `# 7. Wrap-up turn`,
        `This is turn ${n} of ${max}. The scene must end by turn ${max}.`,
        EARLY_END,
        `Wrap-up rule. This comes before every rule above, including the rule to keep the scene going with a question:`,
        `Do not open a new topic. React briefly to what the user said, then lead them to wrap up with this line or a natural variation of it: "${closingPrompt}"`,
        `If you already said that line, do not repeat it; confirm or sum up what was decided and help the user close the conversation.`,
        `If the user has not said goodbye yet, do not say goodbye and keep "shouldEnd" false.`,
      ].join("\n");
    case "final":
      return [
        `# 7. Final turn`,
        `This is turn ${max} of ${max}, the last turn. React briefly to what the user said, then end with a short goodbye that fits the scene.`,
        `Do not ask a question and do not make a new offer. This overrides every rule above about ending with a question.`,
        `Set "shouldEnd" to true.`,
      ].join("\n");
  }
}

export function turnSystem(p: { scenario: Scenario; level: LevelRules; common: string[]; phase: TurnPhase; turnIndex: number; maxTurns: number }): string {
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
    `Return JSON only: {"recast": string or null (see the recast check below), "reply": string (your next line, English only), "shouldEnd": boolean (true only when all success criteria are met and you said goodbye, or this is the final turn), "clarification": boolean (true if you asked the user to repeat or clarify), "sayThis": string or null}.`,
    RECAST_CHECK,
    phaseBlock(p.phase, p.turnIndex, p.maxTurns, s.closingPrompt),
  ].filter(Boolean).join("\n");
}
