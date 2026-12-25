// POST /v1/feedback (REQ-012) + 결정적 후처리 (30-design §6)
import { z } from "zod";
import { ApiError } from "../errors";
import { buildFeedback } from "../prompts/build";
import type { LlmProvider } from "../providers/llm";
import type { FeedbackRequest, Scenario } from "../validate";
import { HANGUL_RE, isQuoteOf, TIMEOUTS } from "./common";

const FbOut = z.object({
  criteria: z.array(z.object({ id: z.string(), met: z.boolean(), quote: z.string().nullable().optional() })),
  goodPoint: z.object({ quote: z.string().nullable().optional(), explanationKo: z.string() }),
  corrections: z.array(z.object({ original: z.string(), corrected: z.string(), natural: z.string(), meaningKo: z.string().optional(), explanationKo: z.string() })),
  noCorrectionAlternative: z.object({ en: z.string().min(1), explanationKo: z.string() }).nullable().optional(),
});
export type FeedbackOut = z.infer<typeof FbOut>;
export const MAX_CORRECTIONS = 3;

export function resultOf(metCount: number, j: Scenario["judgement"]): "success" | "almost" | "retry" {
  if (metCount >= j.successMin) return "success";
  if (metCount >= j.almostMin) return "almost";
  return "retry";
}

const isEnglish = (s: string) => s.trim().length > 0 && !HANGUL_RE.test(s);

export function postProcessFeedback(raw: FeedbackOut, scenario: Scenario, userTexts: string[]) {
  const byId = new Map(raw.criteria.map((c) => [c.id, c]));
  const criteria = scenario.successCriteria.map((sc) => {
    const c = byId.get(sc.id);
    return { id: sc.id, met: !!c?.met, quote: c && isQuoteOf(c.quote, userTexts) ? c.quote! : null };
  });
  const corrections = raw.corrections
    .filter((c) => isQuoteOf(c.original, userTexts) && isEnglish(c.corrected) && isEnglish(c.natural))
    .slice(0, MAX_CORRECTIONS)
    .map((c) => ({ original: c.original, corrected: c.corrected, natural: c.natural, meaningKo: c.meaningKo ?? "", explanationKo: c.explanationKo }));
  const rawAlt = raw.noCorrectionAlternative;
  const alt = !corrections.length && rawAlt && isEnglish(rawAlt.en) ? rawAlt : null;
  if (!corrections.length && !alt) throw new ApiError("UPSTREAM_BAD_OUTPUT", "noCorrectionAlternative missing");
  return {
    criteria,
    result: resultOf(criteria.filter((c) => c.met).length, scenario.judgement),
    goodPoint: { quote: isQuoteOf(raw.goodPoint.quote, userTexts) ? raw.goodPoint.quote! : null, explanationKo: raw.goodPoint.explanationKo },
    corrections,
    noCorrectionAlternative: alt,
  };
}

export async function handleFeedback(req: FeedbackRequest, provider: LlmProvider, model: string) {
  const p = buildFeedback(req);
  const raw = await provider.generateJson<unknown>({ system: p.systemInstruction, contents: p.contents, schema: p.responseSchema, model, timeoutMs: TIMEOUTS.feedback });
  const out = FbOut.safeParse(raw);
  if (!out.success) throw new ApiError("UPSTREAM_BAD_OUTPUT");
  return postProcessFeedback(out.data, req.scenario, req.history.filter((h) => h.speaker === "user").map((h) => h.text));
}
