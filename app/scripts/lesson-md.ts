// 레슨 원문(20-prd.md §4.1·§5, 21-lessons.md)을 기계적으로 읽어 레슨 JSON 초안을 만드는 파서.
// - iter-02부터 loop/iter-02/21-lessons-patch.md(A~D절)를 원문 위에 덮어쓴다 (iter-02 30-design §5.5).
// - build-lessons.ts 가 이 결과에 보조 필드(aliases, setting 등)를 더해 app/content/lessons/*.json 을 쓴다.
// - tests/unit/content-source-match.test.ts 가 이 파서로 원문과 JSON을 대조한다 (TASK-007~009 완료 기준).
import * as fs from "node:fs";
import * as path from "node:path";
import { CLOSING_RULE_RE } from "../src/content/schema";

export const LOOP_DIR = path.resolve(__dirname, "../../loop/iter-01");

export const PATCH_FILE = path.resolve(__dirname, "../../loop/iter-02/21-lessons-patch.md");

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

/** 패치까지 덮은 레슨. 문장 번호는 0부터 */
export interface PatchedLesson extends ParsedLesson {
  targetKo: string[];
  closingPrompt: string;
  wildcards: Record<number, string[]>;
  aliases: Record<number, Record<string, string[]>>;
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

export function loadSource(dir = LOOP_DIR): ParsedLesson[] {
  const prd = fs.readFileSync(path.join(dir, "20-prd.md"), "utf8");
  const doc = fs.readFileSync(path.join(dir, "21-lessons.md"), "utf8");
  return [parsePrdSample(prd), ...parseLessonsDoc(doc, prd)];
}

// ---- iter-02 콘텐츠 패치 (30-design §5.5). 형식이 다르면 오류로 끝낸다 ----

const PATCH_COLS = {
  A: ["레슨 ID", "#", "영어", "한국어 뜻"],
  B: ["레슨 ID", "closingPrompt"],
  C: ["#", "화자", "영어", "한국어 뜻"],
  D: ["레슨 ID", "문장 #", "종류", "목표 표기", "허용 표기"],
};
/** 모범 대화 교체가 꼭 있어야 하는 레슨 (ISS-017) */
const REQUIRED_DIALOGUES = ["BEG-TRV-01", "ADV-TRV-01"];

const fail = (msg: string): never => {
  throw new Error(`21-lessons-patch: ${msg}`);
};

function patchTable(lines: string[], heading: string, cols: string[]): string[][] {
  const at = lines.findIndex((l) => l.trim() === heading);
  if (at < 0) fail(`"${heading}" 절이 없습니다`);
  const after = lines.slice(at + 1);
  const end = after.findIndex((l) => /^#{2,3} /.test(l));
  const sect = end < 0 ? after : after.slice(0, end);
  const head = sect.find((l) => l.trim().startsWith("|"));
  if (!head || cells(head).join("|") !== cols.join("|")) fail(`"${heading}" 표의 열은 ${cols.join(", ")} 이어야 합니다`);
  const rows = tableAfter(sect, 0).map((r) => r.map(clean));
  rows.forEach((r, i) => {
    if (r.length !== cols.length || r.some((c) => !c)) fail(`"${heading}" ${i + 1}행: 칸 수가 다르거나 빈 칸이 있습니다`);
  });
  return rows;
}

export function applyPatch(source: ParsedLesson[], patch: string): PatchedLesson[] {
  const lines = patch.split("\n");
  const out = new Map<string, PatchedLesson>(
    source.map((p) => [p.id, { ...p, targetKo: [], closingPrompt: closingPromptOf(p.criteriaText) ?? "", wildcards: {}, aliases: {} }]),
  );
  const lesson = (id: string) => out.get(id) ?? fail(`모르는 레슨 ID ${id}`);

  for (const [id, n, en, koText] of patchTable(lines, "## A. 목표 표현 한국어 뜻", PATCH_COLS.A)) {
    const p = lesson(id);
    if (p.targetExpressions[Number(n) - 1] !== en) fail(`A절 ${id} #${n}: 영어가 원문 "${p.targetExpressions[Number(n) - 1]}"과 다릅니다`);
    p.targetKo[Number(n) - 1] = koText;
  }
  for (const [id, closing] of patchTable(lines, "## B. closingPrompt", PATCH_COLS.B)) lesson(id).closingPrompt = closing;

  const replaced = new Set<string>();
  for (const l of lines) {
    const m = l.trim().match(/^### C\. (\S+)$/);
    if (!m) continue;
    const rows = patchTable(lines, l.trim(), PATCH_COLS.C);
    if (rows.length < 4 || rows.length > 8 || rows.some((r, i) => r[0] !== String(i + 1))) fail(`C절 ${m[1]}: 1번부터 4~8줄이어야 합니다`);
    lesson(m[1]).modelDialogue = rows.map(([, speaker, en, koText]) => ({ speaker, en, ko: koText }));
    replaced.add(m[1]);
  }
  for (const id of REQUIRED_DIALOGUES) if (!replaced.has(id)) fail(`C절에 ${id} 모범 대화가 없습니다`);

  for (const [id, n, kind, target, allowed] of patchTable(lines, "## D. 따라 하기 동치", PATCH_COLS.D)) {
    const p = lesson(id);
    const i = Number(n) - 1;
    if (!p.shadowing[i]?.en.includes(target)) fail(`D절 ${id} #${n}: "${target}"이(가) 문장에 없습니다`);
    if (kind === "wildcard" && allowed === "-") (p.wildcards[i] ??= []).push(target);
    else if (kind === "alias" && allowed !== "-") (p.aliases[i] ??= {})[target] = allowed.split(" / ");
    else fail(`D절 ${id} #${n}: 종류 "${kind}"와 허용 표기 "${allowed}"가 맞지 않습니다`);
  }

  for (const p of out.values()) {
    const missing = p.targetExpressions.filter((_, i) => !p.targetKo[i]);
    if (missing.length) fail(`A절 ${p.id}: 뜻이 없는 목표 표현 ${missing.length}개`);
    if (!p.closingPrompt) fail(`B절 ${p.id}: closingPrompt가 없습니다`);
  }
  return [...out.values()];
}

export const loadAllParsed = (): PatchedLesson[] => applyPatch(loadSource(), fs.readFileSync(PATCH_FILE, "utf8"));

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

/** 판정 문장 중 공통 판정 문구와 마무리 유도 문장(시점은 프록시 턴 단계가 정한다)을 뺀 나머지를 AI 규칙으로 넘긴다 */
export function trailingRules(trailing: string): string[] {
  return trailing
    .replace(/^판정·최대 턴은 §0 공통\.?\s*/, "")
    .replace(/^판정:\s*C1~C4 모두 = 성공, 3개 = 거의 성공, 2개 이하 = 다시 도전 권장\.\s*/, "")
    .split(/(?<=[.!?]["”]?)\s+(?=[가-힣0-9])/)
    .map((s) => s.trim())
    .filter((s) => s && !CLOSING_RULE_RE.test(s));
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
