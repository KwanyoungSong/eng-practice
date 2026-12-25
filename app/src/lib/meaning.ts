// 한국어 뜻을 문제로 낼 수 있는지 판정 (iter-04 ADR-029): 복습 카드 앞면과 S09 "다시 말해 보기"가 함께 쓴다
import { basicTokens, containsTokens } from "./compare/normalize";

const HANGUL_RE = /[가-힣]/;

/** 문제로 낼 수 있으면 다듬은 뜻, 아니면 null (비었거나, 영어뿐이거나, 정답의 연속 단어가 섞임) */
export function usableMeaning(meaningKo: string | null | undefined, corrected: string): string | null {
  if (!meaningKo || !HANGUL_RE.test(meaningKo)) return null;
  const meaning = basicTokens(meaningKo);
  const answer = basicTokens(corrected);
  const run = Math.min(3, Math.ceil(answer.length / 2));
  for (let i = 0; run > 0 && i + run <= answer.length; i++) if (containsTokens(meaning, answer.slice(i, i + run))) return null;
  return meaningKo.trim();
}
