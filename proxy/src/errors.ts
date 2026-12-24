// 오류 형식 (30-design §6): { error: { code, message, retryable } }
export type ErrorCode =
  | "INVALID_REQUEST" | "UNAUTHORIZED" | "PAYLOAD_TOO_LARGE" | "RATE_LIMITED" | "QUOTA_EXCEEDED"
  | "UPSTREAM_ERROR" | "UPSTREAM_BAD_OUTPUT" | "UPSTREAM_TIMEOUT" | "INTERNAL";

export const ERROR_TABLE: Record<ErrorCode, { status: number; retryable: boolean; message: string }> = {
  INVALID_REQUEST: { status: 400, retryable: false, message: "Invalid request" },
  UNAUTHORIZED: { status: 401, retryable: false, message: "Unauthorized" },
  PAYLOAD_TOO_LARGE: { status: 413, retryable: false, message: "Payload too large" },
  RATE_LIMITED: { status: 429, retryable: true, message: "Rate limited, try again shortly" },
  QUOTA_EXCEEDED: { status: 429, retryable: false, message: "Daily free quota exceeded" },
  UPSTREAM_ERROR: { status: 502, retryable: true, message: "AI service error" },
  UPSTREAM_BAD_OUTPUT: { status: 502, retryable: true, message: "AI returned an invalid response" },
  UPSTREAM_TIMEOUT: { status: 504, retryable: true, message: "AI service timed out" },
  INTERNAL: { status: 500, retryable: true, message: "Internal error" },
};

export class ApiError extends Error {
  constructor(public code: ErrorCode, message?: string, public retryAfterSec?: number, public status?: number) {
    super(message ?? ERROR_TABLE[code].message);
  }
}

export function errorResponse(e: ApiError, extraHeaders: Record<string, string> = {}): Response {
  const t = ERROR_TABLE[e.code];
  const headers: Record<string, string> = { "Content-Type": "application/json", ...extraHeaders };
  if (e.retryAfterSec !== undefined) headers["Retry-After"] = String(e.retryAfterSec);
  return new Response(JSON.stringify({ error: { code: e.code, message: e.message, retryable: t.retryable } }), {
    status: e.status ?? t.status,
    headers,
  });
}
