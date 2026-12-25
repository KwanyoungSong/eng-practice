// PromptBuilder: (kind, level, scenario, flags) → { systemInstruction, contents, responseSchema }
import principles from "./principles.json";
import { turnSystem, LevelRules } from "./turn.system";
import { turnPhase } from "./phase";
import { hintSystem } from "./hint.system";
import { feedbackSystem } from "./feedback.system";
import { FEEDBACK_SCHEMA, HINT_SCHEMA, TURN_SCHEMA } from "./schemas";
import type { ChatContent, JsonSchema } from "../providers/llm";
import type { History, Level, Scenario } from "../validate";

export const PROMPT_VERSION = principles.version;
export interface BuiltPrompt { systemInstruction: string; contents: ChatContent[]; responseSchema: JsonSchema }

const levelRules = (level: Level): LevelRules => principles.levels[level] as LevelRules;

/**
 * contents 계약 (iter-02 30-design §7.1): Gemini contents 는 user 로 시작해야 하므로, 이력의 첫 줄이 AI(시작 대사)면
 * 맨 앞에 합성 user 메시지를 넣는다. 프록시 안에서만 존재한다 — 앱 요청·응답·저장에 나오지 않고 MAX_HISTORY 에도 세지 않는다.
 */
export const SCENE_START = "(The scene starts. Begin in character.)";

export function historyToContents(history: History, userText?: string): ChatContent[] {
  const out: ChatContent[] = history.map((h) => ({ role: h.speaker === "ai" ? "model" : "user", text: h.text }));
  if (userText !== undefined) out.push({ role: "user", text: userText });
  if (out[0]?.role === "model") out.unshift({ role: "user", text: SCENE_START });
  return out;
}

export function buildTurn(p: { level: Level; scenario: Scenario; history: History; userText: string; turnIndex: number; englishOnlyRetry?: boolean }): BuiltPrompt {
  let sys = turnSystem({
    scenario: p.scenario,
    level: levelRules(p.level),
    common: principles.common,
    phase: turnPhase(p.turnIndex, p.scenario.maxTurns),
    turnIndex: p.turnIndex,
    maxTurns: p.scenario.maxTurns,
  });
  if (p.englishOnlyRetry) sys += "\nIMPORTANT: Your previous reply contained Korean. The reply must be written in English only.";
  return { systemInstruction: sys, contents: historyToContents(p.history, p.userText), responseSchema: TURN_SCHEMA as unknown as JsonSchema };
}

export function buildHint(p: { level: Level; scenario: Scenario; history: History; targetExpressions: { en: string; ko?: string }[]; koreanHelp: boolean }): BuiltPrompt {
  const transcript = p.history.map((h) => `${h.speaker === "ai" ? p.scenario.aiRole.name : "Learner"}: ${h.text}`).join("\n");
  return {
    systemInstruction: hintSystem({ scenario: p.scenario, cefr: levelRules(p.level).cefr, targetExpressions: p.targetExpressions, koreanHelp: p.koreanHelp }),
    contents: [{ role: "user", text: `Conversation so far:\n${transcript || p.scenario.openingLine}\n\nSuggest what the learner could say next.` }],
    responseSchema: HINT_SCHEMA as unknown as JsonSchema,
  };
}

export function buildFeedback(p: { level: Level; scenario: Scenario; history: History; hintsUsed: number; targetExpressions?: { en: string; ko?: string }[] }): BuiltPrompt {
  const userLines = p.history.filter((h) => h.speaker === "user").map((h, i) => `U${i + 1}: ${h.text}`);
  const transcript = p.history.map((h) => `${h.speaker === "ai" ? p.scenario.aiRole.name : "User"}: ${h.text}`).join("\n");
  const fb = principles.feedback;
  return {
    systemInstruction: feedbackSystem({
      scenario: p.scenario, cefr: levelRules(p.level).cefr, levelStyle: fb.levelStyle[p.level], priorities: fb.priorities, rules: fb.rules,
      targetExpressions: p.targetExpressions?.map((t) => t.en),
    }),
    contents: [
      {
        role: "user",
        text: `Full transcript:\n${transcript}\n\nNumbered list of the user's utterances (quote ONLY from this list):\n${userLines.join("\n")}\n\nHints used: ${p.hintsUsed}`,
      },
    ],
    responseSchema: FEEDBACK_SCHEMA as unknown as JsonSchema,
  };
}
