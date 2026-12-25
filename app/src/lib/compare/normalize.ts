// TASK-011 단어 비교 정규화 (ADR-008): 소문자, 문장부호 제거, 축약형 동치, aliases 치환
/** [가정] 축약형 동치표 — 목표·인식 양쪽을 풀어 쓴 형태로 맞춘다 */
export const CONTRACTIONS: Record<string, string> = {
  "isn't": "is not", "aren't": "are not", "wasn't": "was not", "weren't": "were not",
  "don't": "do not", "doesn't": "does not", "didn't": "did not",
  "can't": "can not", "cannot": "can not", "won't": "will not", "wouldn't": "would not",
  "couldn't": "could not", "shouldn't": "should not", "haven't": "have not", "hasn't": "has not", "hadn't": "had not",
  "i'm": "i am", "you're": "you are", "we're": "we are", "they're": "they are",
  "it's": "it is", "that's": "that is", "there's": "there is", "here's": "here is",
  "what's": "what is", "how's": "how is", "who's": "who is", "where's": "where is", "he's": "he is", "she's": "she is",
  "i'd": "i would", "you'd": "you would", "we'd": "we would", "they'd": "they would", "it'd": "it would", "that'd": "that would",
  "i'll": "i will", "you'll": "you will", "we'll": "we will", "they'll": "they will", "it'll": "it will", "that'll": "that will",
  "i've": "i have", "you've": "you have", "we've": "we have", "they've": "they have",
  "could've": "could have", "would've": "would have", "should've": "should have",
  "let's": "let us",
};

/** 소문자 + 문장부호 제거(아포스트로피 유지) → 토큰 배열 */
export function basicTokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/(\d),(?=\d{3})/g, "$1") // 52,000 → 52000
    .replace(/(\d):(?=\d{2})/g, "$1") // 10:40 → 1040
    .replace(/[^a-z0-9'\s]/g, " ") // 하이픈·쉼표·물음표 등 → 공백
    .split(/\s+/)
    .map((t) => t.replace(/^'+|'+$/g, ""))
    .filter(Boolean);
}

/** needle 이 hay 안에 연속으로 나오는지 */
export const containsTokens = (hay: string[], needle: string[]): boolean =>
  needle.length > 0 && hay.some((_, i) => needle.every((w, k) => hay[i + k] === w));

export function expandContractions(tokens: string[]): string[] {
  return tokens.flatMap((t) => (CONTRACTIONS[t] ? CONTRACTIONS[t].split(" ") : [t]));
}

/** 인식 결과 쪽 별칭을 목표 표기로 바꾼다 ({"512": ["five twelve"]} 이면 "five twelve" → "512") */
export function applyAliases(tokens: string[], aliases?: Record<string, string[]>): string[] {
  if (!aliases) return tokens;
  let out = tokens;
  for (const [key, alts] of Object.entries(aliases)) {
    const keyToks = basicTokens(key);
    // 긴 별칭부터 치환 (five hundred and twelve 가 five hundred 보다 먼저)
    for (const alt of [...alts].sort((a, b) => basicTokens(b).length - basicTokens(a).length)) {
      const altToks = basicTokens(alt);
      if (!altToks.length) continue;
      const next: string[] = [];
      for (let i = 0; i < out.length; ) {
        if (altToks.every((a, j) => out[i + j] === a)) {
          next.push(...keyToks);
          i += altToks.length;
        } else next.push(out[i++]);
      }
      out = next;
    }
  }
  return out;
}

export function normalizeTokens(text: string, aliases?: Record<string, string[]>): string[] {
  return expandContractions(applyAliases(basicTokens(text), aliases));
}

export interface TargetToken {
  token: string;
  /** 화면에 보이는 원문 단어 위치 */
  displayIndex: number;
}

/** 목표 문장: 화면 단어(공백 분리)별로 정규화 토큰을 만들고 위치를 기억한다 */
export function targetTokens(sentence: string): { display: string[]; tokens: TargetToken[] } {
  const display = sentence.split(/\s+/).filter(Boolean);
  const tokens: TargetToken[] = [];
  display.forEach((w, displayIndex) => {
    for (const token of expandContractions(basicTokens(w))) tokens.push({ token, displayIndex });
  });
  return { display, tokens };
}
