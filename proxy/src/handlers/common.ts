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

export function isQuoteOf(quote: string | null | undefined, userTexts: string[]): boolean {
  if (!quote) return false;
  const q = normQuote(quote);
  return q.length > 0 && userTexts.some((t) => normQuote(t).includes(q));
}
