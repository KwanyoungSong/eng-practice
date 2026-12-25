// POST /v1/feedback (REQ-012) + 결정적 후처리 (30-design §6)
import { z } from "zod";
import { ApiError } from "../errors";
import { buildFeedback } from "../prompts/build";
import type { LlmProvider } from "../providers/llm";
import type { FeedbackRequest, Scenario } from "../validate";
import { HANGUL_RE, isQuoteOf, normQuote, saidIn } from "./common";
import { BUDGETS, RetryDeps, withRetry } from "./retry";

const FbOut = z.object({
  criteria: z.array(z.object({ id: z.string(), met: z.boolean(), quote: z.string().nullable().optional() })),
  goodPoint: z.object({ quote: z.string().nullable().optional(), explanationKo: z.string() }),
  corrections: z.array(z.object({ original: z.string(), corrected: z.string(), natural: z.string(), meaningKo: z.string().optional(), explanationKo: z.string() })),
  noCorrectionAlternative: z.object({ en: z.string(), explanationKo: z.string() }).nullable().optional().catch(null), // 쓸 수 없으면 후처리가 대신 채운다
});
export type FeedbackOut = z.infer<typeof FbOut>;
export const MAX_CORRECTIONS = 3;

export function resultOf(metCount: number, j: Scenario["judgement"]): "success" | "almost" | "retry" {
  if (metCount >= j.successMin) return "success";
  if (metCount >= j.almostMin) return "almost";
  return "retry";
}

const isEnglish = (s: string) => s.trim().length > 0 && !HANGUL_RE.test(s);

/** 대소문자·문장부호·공백만 다른 교정 (iter-05 §5.4). 아포스트로피는 남기므로 its/it's 는 다른 문장이다 */
const isRealChange = (c: { original: string; corrected: string }) => normQuote(c.original) !== normQuote(c.corrected);

/** AI 가 대안을 주지 않았을 때 대신 보여 주는 목표 표현의 설명 (iter-05 §6.3) */
export const UNUSED_TARGET_KO = "이 상황에서 바로 쓸 수 있는 표현이에요. 다음에 한번 써 보세요.";

export function postProcessFeedback(raw: FeedbackOut, scenario: Scenario, userTexts: string[], targetExpressions: { en: string }[] = []) {
  const byId = new Map(raw.criteria.map((c) => [c.id, c]));
  const criteria = scenario.successCriteria.map((sc) => {
    const c = byId.get(sc.id);
    return { id: sc.id, met: !!c?.met, quote: c && isQuoteOf(c.quote, userTexts) ? c.quote! : null };
  });
  const corrections = raw.corrections
    .filter((c) => isQuoteOf(c.original, userTexts) && isRealChange(c) && isEnglish(c.corrected) && isEnglish(c.natural))
    .slice(0, MAX_CORRECTIONS)
    .map((c) => ({ original: c.original, corrected: c.corrected, natural: c.natural, meaningKo: c.meaningKo ?? "", explanationKo: c.explanationKo }));
  const rawAlt = raw.noCorrectionAlternative;
  const alternative = () => {
    if (rawAlt && isEnglish(rawAlt.en)) return rawAlt;
    const unused = targetExpressions.find((t) => !saidIn(t.en, userTexts));
    return unused ? { en: unused.en, explanationKo: UNUSED_TARGET_KO } : null;
  };
  return {
    criteria,
    result: resultOf(criteria.filter((c) => c.met).length, scenario.judgement),
    goodPoint: { quote: isQuoteOf(raw.goodPoint.quote, userTexts) ? raw.goodPoint.quote! : null, explanationKo: raw.goodPoint.explanationKo },
    corrections,
    noCorrectionAlternative: corrections.length ? null : alternative(),
  };
}

export async function handleFeedback(req: FeedbackRequest, provider: LlmProvider, model: string, deps?: RetryDeps) {
  const p = buildFeedback(req);
  const raw = await withRetry(
    (timeoutMs) => provider.generateJson<unknown>({ system: p.systemInstruction, contents: p.contents, schema: p.responseSchema, model, timeoutMs }),
    BUDGETS.feedback,
    deps,
  );
  const out = FbOut.safeParse(raw);
  if (!out.success) throw new ApiError("UPSTREAM_BAD_OUTPUT");
  return postProcessFeedback(out.data, req.scenario, req.history.filter((h) => h.speaker === "user").map((h) => h.text), req.targetExpressions);
}
