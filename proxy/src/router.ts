// 라우터: authenticate → usage.check → handler → usage.record (30-design §8 순서 고정)
// 로그: 경로·상태·지연 ms만 (본문 금지, NFR-05d)
import type { ZodType } from "zod";
import { AppTokenAuth, Authenticator } from "./auth";
import { ApiError, errorResponse } from "./errors";
import type { Env } from "./env";
import { NoopUsageMeter, UsageKind, UsageMeter } from "./usage";
import { FeedbackRequestSchema, HintRequestSchema, MAX_BODY_BYTES, TurnRequestSchema } from "./validate";
import type { LlmProvider } from "./providers/llm";
import { handleTurn } from "./handlers/turn";
import { handleHint } from "./handlers/hint";
import { handleFeedback } from "./handlers/feedback";
import { toApiError } from "./handlers/common";
import type { RetryDeps } from "./handlers/retry";
import { PROMPT_VERSION } from "./prompts/build";

export interface Deps {
  provider: (env: Env) => LlmProvider;
  auth?: Authenticator;
  usage?: UsageMeter;
  /** 재시도의 시계와 대기 (테스트에서 가짜) */
  retry?: RetryDeps;
  /** attempts: 상류 호출 횟수. 다시 시도했을 때만 남긴다 (iter-05 §6.1) */
  log?: (entry: { path: string; status: number; ms: number; code?: string; attempts?: number }) => void;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "X-Prompt-Version": PROMPT_VERSION } });

async function readBody<T>(req: Request, schema: ZodType<T>): Promise<T> {
  const len = Number(req.headers.get("Content-Length") ?? "0");
  if (len > MAX_BODY_BYTES) throw new ApiError("PAYLOAD_TOO_LARGE");
  const buf = await req.arrayBuffer();
  if (buf.byteLength > MAX_BODY_BYTES) throw new ApiError("PAYLOAD_TOO_LARGE");
  let data: unknown;
  try {
    data = JSON.parse(new TextDecoder().decode(buf));
  } catch {
    throw new ApiError("INVALID_REQUEST", "Body must be JSON");
  }
  const r = schema.safeParse(data);
  if (!r.success) throw new ApiError("INVALID_REQUEST", r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ").slice(0, 300));
  return r.data;
}

const ROUTES: Record<string, { kind: UsageKind; run: (req: Request, env: Env, p: LlmProvider, retry?: RetryDeps) => Promise<unknown> }> = {
  "/v1/chat/turn": { kind: "turn", run: async (r, env, p, retry) => handleTurn(await readBody(r, TurnRequestSchema), p, env.GEMINI_MODEL_TURN, retry) },
  "/v1/chat/hint": { kind: "hint", run: async (r, env, p, retry) => handleHint(await readBody(r, HintRequestSchema), p, env.GEMINI_MODEL_TURN, retry) },
  "/v1/feedback": { kind: "feedback", run: async (r, env, p, retry) => handleFeedback(await readBody(r, FeedbackRequestSchema), p, env.GEMINI_MODEL_FEEDBACK, retry) },
};

const counted = (p: LlmProvider, onCall: () => void): LlmProvider => ({
  id: p.id,
  generateJson: (req) => {
    onCall();
    return p.generateJson(req);
  },
});

export function createApp(deps: Deps) {
  const auth = deps.auth ?? new AppTokenAuth();
  const usage = deps.usage ?? new NoopUsageMeter();
  const log = deps.log ?? ((e) => console.log(JSON.stringify(e)));
  return {
    async fetch(req: Request, env: Env): Promise<Response> {
      const t0 = Date.now();
      const path = new URL(req.url).pathname;
      let res: Response;
      let code: string | undefined;
      let attempts = 0;
      try {
        const principal = await auth.authenticate(req, env);
        if (!principal) throw new ApiError("UNAUTHORIZED");
        if (path === "/v1/health" && req.method === "GET") res = json({ ok: true, version: "1" });
        else {
          const route = ROUTES[path];
          if (!route) throw new ApiError("INVALID_REQUEST", "Not found", undefined, 404);
          if (req.method !== "POST") throw new ApiError("INVALID_REQUEST", "Method not allowed", undefined, 405);
          const allowed = await usage.check(principal, route.kind);
          if (!allowed.allowed) throw new ApiError("QUOTA_EXCEEDED");
          const body = await route.run(req, env, counted(deps.provider(env), () => attempts++), deps.retry);
          await usage.record(principal, route.kind);
          res = json(body);
        }
      } catch (e) {
        const err = toApiError(e);
        code = err.code;
        res = errorResponse(err, { "X-Prompt-Version": PROMPT_VERSION });
      }
      log({ path, status: res.status, ms: Date.now() - t0, ...(code ? { code } : {}), ...(attempts > 1 ? { attempts } : {}) });
      return res;
    },
  };
}
