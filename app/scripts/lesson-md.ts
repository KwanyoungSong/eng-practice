// 레슨 원문(20-prd.md §4.1·§5, 21-lessons.md)을 기계적으로 읽어 레슨 JSON 초안을 만드는 파서.
// - build-lessons.ts 가 이 결과에 보조 필드(aliases, setting 등)를 더해 app/content/lessons/*.json 을 쓴다.
// - tests/unit/content-source-match.test.ts 가 이 파서로 원문과 JSON을 대조한다 (TASK-007~009 완료 기준).
import * as fs from "node:fs";
import * as path from "node:path";

export const LOOP_DIR = path.resolve(__dirname, "../../loop/iter-01");

export interface ParsedLesson {
  id: string;
  title: string;
  sceneKo: string;
  targetExpressions: string[];
  modelDialogue: { speaker: string; en: string; ko: string }[];
  shadowing: { en: string; ko: string; tipKo: string }[];
  aiRoleName: string;
  aiRoleKo: string;
  userGoalKo: string;
  openingLine: string;
  criteriaText: string;
  aiRulesText: string;
}

const clean = (s: string) => s.replace(/\*\*/g, "").replace(/\*/g, "").trim();

function cells(row: string): string[] {
  return row
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());
}

/** start 줄 다음에 나오는 첫 마크다운 표의 데이터 행(헤더·구분선 제외) */
function tableAfter(lines: string[], start: number): string[][] {
  let i = start;
  while (i < lines.length && !lines[i].trim().startsWith("|")) i++;
  const rows: string[][] = [];
  let n = 0;
  for (; i < lines.length && lines[i].trim().startsWith("|"); i++, n++) {
    if (n < 2) continue; // 헤더 + ---
    rows.push(cells(lines[i]));
  }
  return rows;
}

function findLine(lines: string[], pred: (l: string) => boolean, from = 0): number {
  for (let i = from; i < lines.length; i++) if (pred(lines[i])) return i;
  throw new Error("line not found");
}

export function quoted(s: string): string[] {
  return [...s.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
}

/** PRD §4.1 표: id → {title, sceneKo, targets} */
export function parsePrdCatalog(prd: string): Record<string, { title: string; sceneKo: string; targets: string[] }> {
  const lines = prd.split("\n");
  const at = findLine(lines, (l) => l.startsWith("### 4.1"));
  const out: Record<string, { title: string; sceneKo: string; targets: string[] }> = {};
  for (const r of tableAfter(lines, at)) {
    const [id, , , title, scene, targets] = r;
    out[id] = { title: clean(title), sceneKo: clean(scene.replace(/\s*\(§5\)\s*$/, "")), targets: quoted(targets) };
  }
  return out;
}

function scenarioRows(lines: string[], at: number): Record<string, string> {
  const rows: Record<string, string> = {};
  for (const [k, v] of tableAfter(lines, at)) rows[clean(k)] = v;
  return rows;
}

function buildParsed(
  id: string,
  cat: { title: string; sceneKo: string; targets: string[] },
  dialogue: string[][],
  shadow: string[][],
  sc: Record<string, string>,
): ParsedLesson {
  const roleRaw = sc["AI 역할"];
  const nameMatch = roleRaw.match(/\*\*([^*]+)\*\*/);
  return {
    id,
    title: cat.title,
    sceneKo: cat.sceneKo,
    targetExpressions: cat.targets,
    modelDialogue: dialogue.map(([, speaker, en, ko]) => ({ speaker: clean(speaker), en: clean(en), ko: clean(ko) })),
    shadowing: shadow.map(([, en, ko, tip]) => ({ en: clean(en), ko: clean(ko), tipKo: clean(tip) })),
    aiRoleName: nameMatch ? nameMatch[1].replace(/\s*\(.*\)$/, "").trim() : "",
    aiRoleKo: clean(roleRaw),
    userGoalKo: clean(sc["사용자 목표 (화면 표시, 한국어)"]),
    openingLine: quoted(sc["시작 대사 (AI)"])[0]?.replace(/\*/g, "") ?? "",
    criteriaText: clean(sc["성공 조건"]),
    aiRulesText: clean(sc["AI 진행 규칙"]),
  };
}

export function parsePrdSample(prd: string): ParsedLesson {
  const lines = prd.split("\n");
  const cat = parsePrdCatalog(prd)["INT-TRV-01"];
  const d = findLine(lines, (l) => l.startsWith("**모범 대화"), findLine(lines, (l) => l.startsWith("## 5.")));
  const s = findLine(lines, (l) => l.startsWith("### 5.1"));
  const c = findLine(lines, (l) => l.startsWith("### 5.2"));
  return buildParsed("INT-TRV-01", cat, tableAfter(lines, d), tableAfter(lines, s), scenarioRows(lines, c));
}

export function parseLessonsDoc(doc: string, prd: string): ParsedLesson[] {
  const lines = doc.split("\n");
  const catalog = parsePrdCatalog(prd);
  const out: ParsedLesson[] = [];
  lines.forEach((l, i) => {
    const m = l.match(/^## (\d)\. ((?:BEG|INT|ADV)-(?:BIZ|DAY|TRV)-\d{2})/);
    if (!m) return;
    const n = m[1];
    const id = m[2];
    const targetsLine = lines[findLine(lines, (x) => x.startsWith("**목표 표현**"), i)];
    const d = findLine(lines, (x) => x.startsWith("**모범 대화"), i);
    const s = findLine(lines, (x) => x.startsWith(`### ${n}.1`), i);
    const c = findLine(lines, (x) => x.startsWith(`### ${n}.2`), i);
    const cat = { ...catalog[id], targets: quoted(targetsLine) };
    out.push(buildParsed(id, cat, tableAfter(lines, d), tableAfter(lines, s), scenarioRows(lines, c)));
  });
  return out;
}

export function loadAllParsed(dir = LOOP_DIR): ParsedLesson[] {
  const prd = fs.readFileSync(path.join(dir, "20-prd.md"), "utf8");
  const doc = fs.readFileSync(path.join(dir, "21-lessons.md"), "utf8");
  return [parsePrdSample(prd), ...parseLessonsDoc(doc, prd)];
}

// ---- 시나리오 텍스트 분해 (원문에 없는 JSON 필드를 기계적으로 만든다: 30-design §5.3 마지막 단락) ----

export interface ParsedCriterion {
  id: string;
  descriptionKo: string;
  checkForAi: string;
  examples?: string[];
}

/** "C1 … / C2 … / C3 … / C4 …. 판정 …" → 조건 배열 + 판정 이후 문장 */
export function splitCriteria(text: string): { criteria: ParsedCriterion[]; trailing: string } {
  const cut = text.search(/\s*판정[:·]/);
  const head = cut >= 0 ? text.slice(0, cut) : text;
  const trailing = cut >= 0 ? text.slice(cut).trim() : "";
  const parts = head.split(/\s\/\s(?=C\d\s)/);
  const criteria = parts.map((p) => {
    const m = p.trim().match(/^(C\d)\s+([\s\S]*)$/);
    if (!m) throw new Error(`성공 조건 형식 오류: ${p}`);
    const body = m[2].trim().replace(/\.$/, "");
    const examples: string[] = [];
    let desc = body;
    for (const g of body.matchAll(/\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g)) {
      const inner = g[1];
      const q = quoted(inner);
      if (q.length) examples.push(...q);
      else if (!/[가-힣]/.test(inner)) examples.push(...inner.split(/\s\/\s/).map((x) => x.trim()));
      else continue;
      desc = desc.replace(g[0], "");
    }
    desc = desc.replace(/\s+/g, " ").replace(/\s+([,.])/g, "$1").trim();
    return { id: m[1], descriptionKo: desc, checkForAi: body, ...(examples.length ? { examples } : {}) };
  });
  return { criteria, trailing };
}

/** 판정 문장 중 공통 판정 문구를 뺀 나머지(마무리 유도 등)를 AI 규칙으로 넘긴다 */
export function trailingRules(trailing: string): string[] {
  return trailing
    .replace(/^판정·최대 턴은 §0 공통\.?\s*/, "")
    .replace(/^판정:\s*C1~C4 모두 = 성공, 3개 = 거의 성공, 2개 이하 = 다시 도전 권장\.\s*/, "")
    .split(/(?<=[.!?]["”]?)\s+(?=[가-힣0-9])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function closingPromptOf(text: string): string | null {
  const m = text.match(/AI가 "([^"]+)"(?:으)?로 마무리를 유도/);
  return m ? m[1] : null;
}

export function splitRules(text: string): string[] {
  return text
    .split(/(?<=[.!?]["”)]?)\s+(?=[가-힣])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function goalSteps(userGoalKo: string): string[] {
  const main = userGoalKo.split("[내 정보]")[0];
  return main
    .split(/[①②③④⑤⑥]/)
    .slice(1)
    .map((s) => s.trim());
}
