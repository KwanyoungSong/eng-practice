// TASK-012 단어 정렬·일치율·판정 (ADR-008, PRD §5.3)
import { normalizeTokens, targetTokens } from "./normalize";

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

type Op = "match" | "sub" | "del" | "ins";

/** 단어 단위 Levenshtein + 역추적. 편집 수가 같으면 일치 단어가 많은 경로를 고른다 */
const BIG = 1000;
export function alignTokens(target: string[], rec: string[]): Op[] {
  const n = target.length;
  const m = rec.length;
  const d: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = 0; i <= n; i++) d[i][0] = i * BIG;
  for (let j = 0; j <= m; j++) d[0][j] = j * BIG;
  const diag = (i: number, j: number) => (target[i - 1] === rec[j - 1] ? -1 : BIG);
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++) d[i][j] = Math.min(d[i - 1][j - 1] + diag(i, j), d[i - 1][j] + BIG, d[i][j - 1] + BIG);
  const ops: Op[] = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + diag(i, j)) {
      ops.push(target[i - 1] === rec[j - 1] ? "match" : "sub");
      i--;
      j--;
    } else if (i > 0 && d[i][j] === d[i - 1][j] + BIG) {
      ops.push("del");
      i--;
    } else {
      ops.push("ins");
      j--;
    }
  }
  return ops.reverse();
}

export function compareSentence(target: string, recognized: string, aliases?: Record<string, string[]>): CompareResult {
  const { display, tokens } = targetTokens(target);
  const rec = normalizeTokens(recognized, aliases);
  // 목표 쪽은 원문에 alias 키가 그대로 있으므로 정규화만 한다
  const ops = alignTokens(tokens.map((t) => t.token), rec);
  const tokStatus: WordStatus[] = [];
  const extra: string[] = [];
  let ri = 0;
  for (const op of ops) {
    if (op === "match") { tokStatus.push("match"); ri++; }
    else if (op === "sub") { tokStatus.push("substituted"); ri++; }
    else if (op === "del") tokStatus.push("missing");
    else extra.push(rec[ri++]);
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
