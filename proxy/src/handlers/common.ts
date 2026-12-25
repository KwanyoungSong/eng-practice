import { ApiError } from "../errors";
import { ProviderError } from "../providers/llm";

export const TIMEOUTS = { turn: 8000, hint: 8000, feedback: 15000 }; // [가정] 30-design §11-9
export const HANGUL_RE = /[가-힣]/;

export function toApiError(e: unknown): ApiError {
  if (e instanceof ApiError) return e;
  if (e instanceof ProviderError) return new ApiError(e.code, undefined, e.retryAfterSec);
  return new ApiError("INTERNAL");
}

/** 인용 검사용 정규화: 소문자, 문장부호 제거, 공백 정리 */
export const normQuote = (s: string) =>
  s.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9'\s]/g, " ").replace(/\s+/g, " ").trim();

const quoteWords = (s: string) => normQuote(s).split(" ").filter(Boolean);
export const MIN_QUOTE_WORDS = 3;

/**
 * 인용 검사 (iter-02 30-design §6, ISS-018): 단어 배열이 사용자 발화 하나 안에 연속으로 나오고,
 * 3단어 이상이거나 그 발화 단어 수의 50% 이상이어야 한다.
 */
export function isQuoteOf(quote: string | null | undefined, userTexts: string[]): boolean {
  const q = quoteWords(quote ?? "");
  if (!q.length) return false;
  return userTexts.some((t) => {
    const u = quoteWords(t);
    if (q.length < MIN_QUOTE_WORDS && q.length < u.length * 0.5) return false;
    return u.some((_, i) => q.every((w, j) => u[i + j] === w));
  });
}
