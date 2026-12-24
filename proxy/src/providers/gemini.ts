// GeminiProvider: REST generateContent + responseSchema (ADR-004). SDK 대신 fetch.
import { GenerateRequest, LlmProvider, ProviderError } from "./llm";

export const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta";
type FetchFn = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

/** [가정] 429 구분: QuotaFailure.violations[].quotaId 에 PerDay → 일일 한도, 그 외 분당 한도 (30-design §6) */
export function classify429(body: unknown): { code: "QUOTA_EXCEEDED" | "RATE_LIMITED"; retryAfterSec?: number } {
  const details = ((body as any)?.error?.details ?? []) as any[];
  const perDay = details.some((d) => (d?.violations ?? []).some((v: any) => /PerDay/i.test(String(v?.quotaId ?? ""))));
  const retry = details.find((d) => typeof d?.retryDelay === "string")?.retryDelay as string | undefined;
  const sec = retry ? Math.ceil(parseFloat(retry)) : undefined;
  return perDay ? { code: "QUOTA_EXCEEDED" } : { code: "RATE_LIMITED", ...(sec !== undefined && !isNaN(sec) ? { retryAfterSec: sec } : {}) };
}

export class GeminiProvider implements LlmProvider {
  readonly id = "gemini";
  constructor(private apiKey: string, private fetchFn: FetchFn = (i, init) => fetch(i, init)) {}

  async generateJson<T>(req: GenerateRequest): Promise<T> {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), req.timeoutMs);
    let res: Response;
    try {
      res = await this.fetchFn(`${GEMINI_BASE}/models/${encodeURIComponent(req.model)}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": this.apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: req.system }] },
          contents: req.contents.map((c) => ({ role: c.role, parts: [{ text: c.text }] })),
          generationConfig: { responseMimeType: "application/json", responseSchema: req.schema },
        }),
        signal: ctrl.signal,
      });
    } catch (e) {
      if (ctrl.signal.aborted) throw new ProviderError("UPSTREAM_TIMEOUT");
      throw new ProviderError("UPSTREAM_ERROR", "network");
    } finally {
      clearTimeout(timer);
    }
    if (res.status === 429) {
      const c = classify429(await res.json().catch(() => null));
      throw new ProviderError(c.code, undefined, c.retryAfterSec);
    }
    if (!res.ok) throw new ProviderError("UPSTREAM_ERROR", `status ${res.status}`);
    const body = (await res.json().catch(() => null)) as any;
    const text = body?.candidates?.[0]?.content?.parts?.map((p: any) => p?.text ?? "").join("");
    if (!text) throw new ProviderError("UPSTREAM_BAD_OUTPUT", "empty candidate");
    try {
      return JSON.parse(text) as T;
    } catch {
      throw new ProviderError("UPSTREAM_BAD_OUTPUT", "invalid json");
    }
  }
}
