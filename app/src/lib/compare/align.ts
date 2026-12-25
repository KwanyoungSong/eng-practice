// TASK-012 단어 정렬·일치율·판정 (ADR-008, PRD §5.3) + 와일드카드 (iter-02 ADR-013)
import { basicTokens, containsTokens, normalizeTokens, targetTokens } from "./normalize";

export const THRESHOLDS = { pass: 80, almost: 60 } as const;
export type Verdict = "pass" | "almost" | "retry";
export type WordStatus = "match" | "substituted" | "missing";

export interface CompareResult {
  score: number; // 0~100
  verdict: Verdict;
  /** 화면 단어별 결과 (목표 문장 순서) */
  words: { text: string; status: WordStatus }[];
  /** 인식 쪽에만 있는 단어 */
  extra: string[];
  recognizedTokens: string[];
}

export function verdictOf(score: number): Verdict {
  if (score >= THRESHOLDS.pass) return "pass";
  if (score >= THRESHOLDS.almost) return "almost";
  return "retry";
}

/** 와일드카드 1개가 받는 인식 단어 수 상한 [가정] (iter-02 ADR-013) */
export const WILDCARD_MAX_WORDS = 3;

export interface CompareHints { aliases?: Record<string, string[]>; wildcards?: string[] }

type Op =
  | { t: "match" | "sub" | "del" | "ins" }
  /** 와일드카드 구간: 목표 단어 size 개가 인식 단어 take 개와 일치 (0 = 짝 없음) */
  | { t: "wild"; size: number; take: number };

/** 정렬 단위: 일반 단어 또는 와일드카드 구간(목표 단어 size 개를 한 덩어리로) */
type Unit = { token: string } | { wild: number };

/**
 * 단어 단위 Levenshtein + 역추적. 편집 수가 같으면 일치 단어가 많은 경로를 고른다.
 * 비용: 일치 -1, 와일드카드 일치 0, 치환·삭제·삽입 BIG. 값이 같으면 와일드카드를 쓰지 않는 경로가 먼저다.
 */
const BIG = 1000;
function alignUnits(units: Unit[], rec: string[]): Op[] {
  const n = units.length;
  const m = rec.length;
  const d: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  const diag = (i: number, j: number) => {
    const u = units[i - 1];
    return "token" in u ? (u.token === rec[j - 1] ? -1 : BIG) : Infinity;
  };
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      if (!i && !j) continue;
      let v = Infinity;
      if (i && j) v = Math.min(v, d[i - 1][j - 1] + diag(i, j));
      if (i) v = Math.min(v, d[i - 1][j] + BIG);
      if (j) v = Math.min(v, d[i][j - 1] + BIG);
      if (i && "wild" in units[i - 1]) for (let k = 1; k <= Math.min(WILDCARD_MAX_WORDS, j); k++) v = Math.min(v, d[i - 1][j - k]);
      d[i][j] = v;
    }
  const ops: Op[] = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    const u = i > 0 ? units[i - 1] : null;
    if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + diag(i, j)) {
      ops.push({ t: diag(i, j) === -1 ? "match" : "sub" });
      i--;
      j--;
    } else if (u && d[i][j] === d[i - 1][j] + BIG) {
      ops.push("wild" in u ? { t: "wild", size: u.wild, take: 0 } : { t: "del" });
      i--;
    } else if (j > 0 && d[i][j] === d[i][j - 1] + BIG) {
      ops.push({ t: "ins" });
      j--;
    } else {
      let k = 1;
      while (d[i][j] !== d[i - 1][j - k]) k++;
      ops.push({ t: "wild", size: (u as { wild: number }).wild, take: k });
      i--;
      j -= k;
    }
  }
  return ops.reverse();
}

/** 와일드카드 없는 정렬 (연산 이름만) */
export const alignTokens = (target: string[], rec: string[]): Op["t"][] => alignUnits(target.map((token) => ({ token })), rec).map((o) => o.t);

function toUnits(tokens: string[], wildcards: string[] = []): Unit[] {
  const pats = wildcards.map((w) => normalizeTokens(w)).filter((p) => p.length > 0);
  const units: Unit[] = [];
  for (let i = 0; i < tokens.length; ) {
    const hit = pats.find((p) => p.every((w, k) => tokens[i + k] === w));
    if (hit) units.push({ wild: hit.length });
    else units.push({ token: tokens[i] });
    i += hit ? hit.length : 1;
  }
  return units;
}

/** 목표 문장에 없는 별칭 키는 점수를 올릴 수 없고 인식 단어만 바꾸므로 뺀다 (레슨 전체 별칭을 넘기는 복습·다시 말해 보기) */
function aliasesIn(target: string, aliases?: Record<string, string[]>) {
  if (!aliases) return undefined;
  const t = basicTokens(target);
  return Object.fromEntries(Object.entries(aliases).filter(([key]) => containsTokens(t, basicTokens(key))));
}

export function compareSentence(target: string, recognized: string, aliases?: Record<string, string[]>, wildcards?: string[]): CompareResult {
  const { display, tokens } = targetTokens(target);
  const rec = normalizeTokens(recognized, aliasesIn(target, aliases));
  // 목표 쪽은 원문에 alias 키가 그대로 있으므로 정규화만 한다
  const ops = alignUnits(toUnits(tokens.map((t) => t.token), wildcards), rec);
  const tokStatus: WordStatus[] = [];
  const extra: string[] = [];
  let ri = 0;
  for (const op of ops) {
    if (op.t === "match") { tokStatus.push("match"); ri++; }
    else if (op.t === "sub") { tokStatus.push("substituted"); ri++; }
    else if (op.t === "del") tokStatus.push("missing");
    else if (op.t === "wild") {
      for (let k = 0; k < op.size; k++) tokStatus.push(op.take ? "match" : "missing");
      ri += op.take;
    } else extra.push(rec[ri++]);
  }
  const matched = tokStatus.filter((s) => s === "match").length;
  const score = tokens.length ? Math.round((matched / tokens.length) * 100) : 0;
  const rank: Record<WordStatus, number> = { match: 0, substituted: 1, missing: 2 };
  const words = display.map((text, idx) => {
    const st = tokens.map((t, k) => (t.displayIndex === idx ? tokStatus[k] : null)).filter((s): s is WordStatus => !!s);
    const status = st.reduce<WordStatus>((w, s) => (rank[s] > rank[w] ? s : w), "match");
    return { text, status };
  });
  return { score, verdict: verdictOf(score), words, extra, recognizedTokens: rec };
}

/** <60% 일 때 "앞/뒤 두 덩어리" 제안 (splitAt 없으면 단어 수/2) */
export function splitSentence(sentence: string, splitAt?: number): [string, string] {
  const w = sentence.split(/\s+/).filter(Boolean);
  const at = Math.min(Math.max(splitAt ?? Math.floor(w.length / 2), 1), Math.max(w.length - 1, 1));
  return [w.slice(0, at).join(" "), w.slice(at).join(" ")];
}
