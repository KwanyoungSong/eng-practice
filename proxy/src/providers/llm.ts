// AI 제공자 어댑터 (30-design §8, NFR-06)
export interface ChatContent { role: "user" | "model"; text: string }
/** Gemini responseSchema (OpenAPI 부분집합) */
export type JsonSchema = Record<string, unknown>;

export type ProviderErrorCode = "RATE_LIMITED" | "QUOTA_EXCEEDED" | "UPSTREAM_ERROR" | "UPSTREAM_TIMEOUT" | "UPSTREAM_BAD_OUTPUT";
export class ProviderError extends Error {
  constructor(public code: ProviderErrorCode, message?: string, public retryAfterSec?: number, /** 상류의 HTTP 상태 (응답을 받았을 때만) */ public upstreamStatus?: number) {
    super(message ?? code);
  }
}

export interface GenerateRequest { system: string; contents: ChatContent[]; schema: JsonSchema; model: string; timeoutMs: number }
export interface LlmProvider {
  readonly id: string;
  generateJson<T>(req: GenerateRequest): Promise<T>;
}
