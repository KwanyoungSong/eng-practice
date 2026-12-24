// Cloudflare Worker 진입점 (ADR-006 무상태 프록시)
import { createApp } from "./router";
import { GeminiProvider } from "./providers/gemini";
import type { Env } from "./env";

const app = createApp({ provider: (env) => new GeminiProvider(env.GEMINI_API_KEY) });

export default {
  fetch(req: Request, env: Env): Promise<Response> {
    return app.fetch(req, env);
  },
};
