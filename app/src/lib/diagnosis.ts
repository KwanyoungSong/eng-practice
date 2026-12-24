// TASK-015 레벨 진단 채점 (REQ-001, 30-design §5.4 [가정])
import type { DiagnosisItem, Level } from "../content/schema";

export type Answers = Record<string, boolean>; // 문항 id → "할 수 있다"

export interface Recommendation {
  level: Level;
  /** 근거 문항 (추천 레벨의 "할 수 있다" 문항, 없으면 그 레벨 첫 문항) */
  evidence: DiagnosisItem[];
}

export function recommendLevel(items: DiagnosisItem[], answers: Answers): Recommendation {
  const yes = (lv: Level) => items.filter((i) => i.level === lv && answers[i.id]).length;
  const total = (lv: Level) => items.filter((i) => i.level === lv).length;
  const b = yes("BEG");
  const n = yes("INT");
  const a = yes("ADV");
  let level: Level = "BEG";
  if (b === total("BEG") && n >= 1) level = "INT";
  if (level === "INT" && n === total("INT") && a >= 1) level = "ADV";
  const ofLevel = items.filter((i) => i.level === level);
  const evidence = ofLevel.filter((i) => answers[i.id]);
  return { level, evidence: evidence.length ? evidence : ofLevel.slice(0, 1) };
}
