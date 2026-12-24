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
import { PROMPT_VERSION } from "./prompts/build";

export interface Deps {
  provider: (env: Env) => LlmProvider;
  auth?: Authenticator;
  usage?: UsageMeter;
  log?: (entry: { path: string; status: number; ms: number; code?: string }) => void;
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

const ROUTES: Record<string, { kind: UsageKind; run: (req: Request, env: Env, p: LlmProvider) => Promise<unknown> }> = {
  "/v1/chat/turn": { kind: "turn", run: async (r, env, p) => handleTurn(await readBody(r, TurnRequestSchema), p, env.GEMINI_MODEL_TURN) },
  "/v1/chat/hint": { kind: "hint", run: async (r, env, p) => handleHint(await readBody(r, HintRequestSchema), p, env.GEMINI_MODEL_TURN) },
  "/v1/feedback": { kind: "feedback", run: async (r, env, p) => handleFeedback(await readBody(r, FeedbackRequestSchema), p, env.GEMINI_MODEL_FEEDBACK) },
};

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
          const body = await route.run(req, env, deps.provider(env));
          await usage.record(principal, route.kind);
          res = json(body);
        }
      } catch (e) {
        const err = toApiError(e);
        code = err.code;
        res = errorResponse(err, { "X-Prompt-Version": PROMPT_VERSION });
      }
      log({ path, status: res.status, ms: Date.now() - t0, ...(code ? { code } : {}) });
      return res;
    },
  };
}
