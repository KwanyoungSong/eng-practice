// TASK-024 GeminiProvider: 정상·429(분/일)·500·타임아웃·잘못된 JSON
import { describe, expect, it } from "vitest";
import { classify429, GeminiProvider } from "../src/providers/gemini";
import { ProviderError } from "../src/providers/llm";
import { FakeProvider } from "../src/providers/fake";

const REQ = { system: "sys", contents: [{ role: "user" as const, text: "hi" }], schema: { type: "OBJECT" }, model: "m-1", timeoutMs: 50 };
const res = (status: number, body: unknown) => new Response(typeof body === "string" ? body : JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const ok = (obj: unknown) => res(200, { candidates: [{ content: { parts: [{ text: JSON.stringify(obj) }] } }] });
// 실제 응답 형태는 사람이 키를 준비한 뒤 확인해 픽스처로 고정한다 (30-design §6 [가정])
const quota = (quotaId: string, retryDelay?: string) => ({
  error: {
    code: 429, status: "RESOURCE_EXHAUSTED",
    details: [
      { "@type": "type.googleapis.com/google.rpc.QuotaFailure", violations: [{ quotaId }] },
      ...(retryDelay ? [{ "@type": "type.googleapis.com/google.rpc.RetryInfo", retryDelay }] : []),
    ],
  },
});
async function codeOf(p: Promise<unknown>) {
  try { await p; return "OK"; } catch (e) { return e instanceof ProviderError ? e.code : `other:${e}`; }
}

describe("GeminiProvider", () => {
  it("정상: URL·헤더·본문, JSON 파싱", async () => {
    let seen: { url: string; init: RequestInit } | null = null;
    const g = new GeminiProvider("KEY", async (u, init) => ((seen = { url: String(u), init: init! }), ok({ reply: "Hi" })));
    expect(await g.generateJson(REQ)).toEqual({ reply: "Hi" });
    expect(seen!.url).toBe("https://generativelanguage.googleapis.com/v1beta/models/m-1:generateContent");
    expect((seen!.init.headers as Record<string, string>)["x-goog-api-key"]).toBe("KEY");
    const body = JSON.parse(String(seen!.init.body));
    expect(body.generationConfig).toEqual({ responseMimeType: "application/json", responseSchema: { type: "OBJECT" } });
    expect(body.systemInstruction.parts[0].text).toBe("sys");
    expect(body.contents).toEqual([{ role: "user", parts: [{ text: "hi" }] }]);
  });
  it("429 분당 → RATE_LIMITED + retryAfter", async () => {
    const g = new GeminiProvider("K", async () => res(429, quota("GenerateRequestsPerMinutePerProjectPerModel-FreeTier", "31s")));
    const e = (await g.generateJson(REQ).catch((x) => x)) as ProviderError;
    expect(e).toBeInstanceOf(ProviderError);
    expect(e.code).toBe("RATE_LIMITED");
    expect(e.retryAfterSec).toBe(31);
  });
  it("429 일일 → QUOTA_EXCEEDED", async () => {
    const g = new GeminiProvider("K", async () => res(429, quota("GenerateRequestsPerDayPerProjectPerModel-FreeTier")));
    expect(await codeOf(g.generateJson(REQ))).toBe("QUOTA_EXCEEDED");
    expect(classify429(null).code).toBe("RATE_LIMITED");
  });
  it("500/403 → UPSTREAM_ERROR, 네트워크 실패 → UPSTREAM_ERROR", async () => {
    expect(await codeOf(new GeminiProvider("K", async () => res(500, "x")).generateJson(REQ))).toBe("UPSTREAM_ERROR");
    expect(await codeOf(new GeminiProvider("K", async () => res(403, {})).generateJson(REQ))).toBe("UPSTREAM_ERROR");
    expect(await codeOf(new GeminiProvider("K", async () => { throw new TypeError("fail"); }).generateJson(REQ))).toBe("UPSTREAM_ERROR");
  });
  it("타임아웃 → UPSTREAM_TIMEOUT", async () => {
    const g = new GeminiProvider("K", (_u, init) => new Promise((_r, rej) => init!.signal!.addEventListener("abort", () => rej(new Error("aborted")))));
    expect(await codeOf(g.generateJson(REQ))).toBe("UPSTREAM_TIMEOUT");
  });
  it("잘못된 JSON / 빈 후보 → UPSTREAM_BAD_OUTPUT", async () => {
    const bad = res(200, { candidates: [{ content: { parts: [{ text: "{not json" }] } }] });
    expect(await codeOf(new GeminiProvider("K", async () => bad).generateJson(REQ))).toBe("UPSTREAM_BAD_OUTPUT");
    expect(await codeOf(new GeminiProvider("K", async () => res(200, { candidates: [] })).generateJson(REQ))).toBe("UPSTREAM_BAD_OUTPUT");
  });
  it("FakeProvider: 큐 순서, 오류 주입, 큐 비면 UPSTREAM_ERROR", async () => {
    const f = new FakeProvider([{ a: 1 }, new ProviderError("QUOTA_EXCEEDED")]);
    expect(await f.generateJson(REQ)).toEqual({ a: 1 });
    expect(await codeOf(f.generateJson(REQ))).toBe("QUOTA_EXCEEDED");
    expect(await codeOf(f.generateJson(REQ))).toBe("UPSTREAM_ERROR");
    expect(f.calls).toHaveLength(3);
  });
});
