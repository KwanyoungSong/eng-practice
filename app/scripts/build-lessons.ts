// 개발용 1회성 변환 도구: 원문(md) → app/content/lessons/*.json, index.json
// 실행: cd app && npx tsx scripts/build-lessons.ts
// 원문을 바꾸면 다시 실행한다. JSON이 앱의 단일 원본이고, 원문 대조는 tests/unit/content-source-match.test.ts가 한다.
import * as fs from "node:fs";
import * as path from "node:path";
import { closingPromptOf, goalSteps, loadAllParsed, ParsedLesson, splitCriteria, splitRules, trailingRules } from "./lesson-md";

const OUT = path.resolve(__dirname, "../content");

/** 원문에 없는 보조 필드. 근거는 각 레슨 "피드백 기준 — 동일 취급" 문장, [가정]은 dev-report §5 */
const EXTRA: Record<
  string,
  { cefr: string; setting: string; aliases?: Record<number, Record<string, string[]>>; closingPrompt?: string }
> = {
  "INT-TRV-01": {
    cefr: "B1",
    setting: "phone call",
    aliases: { 0: { "512": ["five twelve", "five one two", "five hundred twelve", "five hundred and twelve"] } },
  },
  "BEG-BIZ-01": { cefr: "A1–A2", setting: "video call", aliases: { 0: { okay: ["ok"] } } },
  // [가정] 원문에 마무리 유도 대사가 없어 공통 기본값 사용
  "BEG-DAY-01": { cefr: "A1–A2", setting: "in person at a cafe counter", closingPrompt: "Is there anything else I can get you?" },
  "BEG-TRV-01": { cefr: "A1–A2", setting: "in person at an airline check-in counter", closingPrompt: "Is there anything else I can help you with?" },
  "INT-BIZ-01": { cefr: "B1–B2", setting: "video team meeting" },
  "INT-DAY-01": { cefr: "B1–B2", setting: "in person at a store's customer service counter" },
  // [가정] 원문에 마무리 유도 대사 없음
  "ADV-BIZ-01": {
    cefr: "B2–C1",
    setting: "video call",
    closingPrompt: "Is there anything else you want to go over before we wrap up?",
    aliases: {
      0: { "we'd": ["we had"] },
      2: { "two-year": ["2-year", "2 year"] },
      4: { "fifty-two thousand": ["52,000", "52000", "52k", "52 thousand"] },
    },
  },
  "ADV-DAY-01": { cefr: "B2–C1", setting: "in person at a cafe" },
  "ADV-TRV-01": {
    cefr: "B2–C1",
    setting: "in person at a train station lost and found office",
    aliases: { 1: { "10:40": ["ten forty", "1040"], third: ["3rd"] } },
  },
};

function toJson(p: ParsedLesson) {
  const extra = EXTRA[p.id];
  const [level, situation] = p.id.split("-");
  const firstSpeaker = p.modelDialogue[0].speaker;
  const { criteria, trailing } = splitCriteria(p.criteriaText);
  const closing = closingPromptOf(p.criteriaText) ?? extra.closingPrompt;
  if (!closing) throw new Error(`${p.id}: closingPrompt 없음`);
  return {
    schemaVersion: 1,
    id: p.id,
    level,
    cefr: extra.cefr,
    situation,
    title: { ko: p.title },
    sceneKo: p.sceneKo,
    targetExpressions: p.targetExpressions.map((en) => ({ en })),
    modelDialogue: p.modelDialogue.map((d) => ({ speaker: d.speaker, role: d.speaker === firstSpeaker ? "ai" : "user", en: d.en, ko: d.ko })),
    shadowing: p.shadowing.map((s, i) => ({ ...s, ...(extra.aliases?.[i] ? { aliases: extra.aliases[i] } : {}) })),
    scenario: {
      aiRole: { name: p.aiRoleName, descriptionKo: p.aiRoleKo },
      userGoalKo: p.userGoalKo,
      goalStepsKo: goalSteps(p.userGoalKo),
      setting: extra.setting,
      openingLine: p.openingLine,
      successCriteria: criteria,
      judgement: { successMin: 4, almostMin: 3 },
      maxTurns: 12,
      closingPrompt: closing,
      aiRules: [...splitRules(p.aiRulesText), ...trailingRules(trailing)],
    },
  };
}

if (require.main === module) {
  fs.mkdirSync(path.join(OUT, "lessons"), { recursive: true });
  const ids: string[] = [];
  for (const p of loadAllParsed()) {
    fs.writeFileSync(path.join(OUT, "lessons", `${p.id}.json`), JSON.stringify(toJson(p), null, 2) + "\n");
    ids.push(p.id);
  }
  const order = ["BEG", "INT", "ADV"].flatMap((l) => ["BIZ", "DAY", "TRV"].map((s) => `${l}-${s}-01`)).filter((id) => ids.includes(id));
  fs.writeFileSync(path.join(OUT, "index.json"), JSON.stringify({ schemaVersion: 1, lessons: order }, null, 2) + "\n");
  console.log(`wrote ${ids.length} lessons`);
}

export { toJson };

// Metro는 정적 require만 번들하므로 레슨 목록 파일을 생성한다
if (require.main === module) {
  const ids = (JSON.parse(fs.readFileSync(path.join(OUT, "index.json"), "utf8")) as { lessons: string[] }).lessons;
  const body = ids.map((id) => `  "${id}": require("../../content/lessons/${id}.json"),`).join("\n");
  fs.writeFileSync(
    path.resolve(__dirname, "../src/content/bundle.generated.ts"),
    `// 자동 생성 (scripts/build-lessons.ts). 직접 수정하지 마세요.\n/* eslint-disable @typescript-eslint/no-require-imports */\nexport const BUNDLED_LESSONS: Record<string, unknown> = {\n${body}\n};\n`,
  );
}
