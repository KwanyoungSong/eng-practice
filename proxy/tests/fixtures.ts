import lesson from "../../app/content/lessons/INT-TRV-01.json";
import beg from "../../app/content/lessons/BEG-DAY-01.json";
import type { Env } from "../src/env";

const toScenario = (l: typeof lesson | typeof beg) => {
  const { goalStepsKo: _g, ...s } = l.scenario;
  return s;
};
export const SCENARIO = toScenario(lesson);
export const BEG_SCENARIO = toScenario(beg);
export const ENV: Env = { GEMINI_API_KEY: "test-key", APP_TOKEN: "tok-123", GEMINI_MODEL_TURN: "turn-model", GEMINI_MODEL_FEEDBACK: "fb-model" };
export const HISTORY = [
  { speaker: "ai" as const, text: SCENARIO.openingLine },
  { speaker: "user" as const, text: "Hi, I'm in room 512. I want change room." },
];
export const turnBody = (over: Record<string, unknown> = {}) => ({
  lessonId: "INT-TRV-01", level: "INT", scenario: SCENARIO, history: HISTORY.slice(0, 1), userText: "Hi, I'm in room 512. I want change room.", turnIndex: 1, ...over,
});
export function req(path: string, body?: unknown, headers: Record<string, string> = {}, method = body === undefined ? "GET" : "POST") {
  return new Request(`https://proxy.test${path}`, {
    method,
    headers: { "Content-Type": "application/json", "X-App-Token": ENV.APP_TOKEN, ...headers },
    ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }),
  });
}
