// 비교 힌트 고르기 (iter-02 30-design §5.4). 따라 하기·복습·다시 말해 보기가 함께 쓴다.
import type { Lesson } from "../../content/schema";
import { dedupeKeyOf } from "../../data/repos/review";
import type { CompareHints } from "./align";

/** en 이 레슨의 따라 하기 문장이면 그 문장의 힌트, 아니면 레슨 전체 aliases 의 합집합 */
export function compareHintsFor(lesson: Lesson, en: string): CompareHints {
  const key = dedupeKeyOf(en);
  const own = lesson.shadowing.find((x) => dedupeKeyOf(x.en) === key);
  if (own) return { aliases: own.aliases, wildcards: own.wildcards };
  const aliases: Record<string, string[]> = {};
  for (const x of lesson.shadowing)
    for (const [k, alts] of Object.entries(x.aliases ?? {})) aliases[k] = [...new Set([...(aliases[k] ?? []), ...alts])];
  return { aliases };
}
