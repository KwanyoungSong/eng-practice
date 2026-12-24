// 인증 (30-design §8). 이번 반복: AppTokenAuth = X-App-Token 비교. APP_TOKEN은 비밀이 아닌 앱 식별 토큰(ADR-006).
import type { Env } from "./env";

export interface Principal { userId: string; tier: "free" | "premium" }
export interface Authenticator { authenticate(req: Request, env: Env): Promise<Principal | null> }

function constantTimeEqual(a: string, b: string): boolean {
  const ea = new TextEncoder().encode(a);
  const eb = new TextEncoder().encode(b);
  let diff = ea.length ^ eb.length;
  for (let i = 0; i < Math.max(ea.length, eb.length); i++) diff |= (ea[i] ?? 0) ^ (eb[i] ?? 0);
  return diff === 0;
}

export class AppTokenAuth implements Authenticator {
  async authenticate(req: Request, env: Env): Promise<Principal | null> {
    const token = req.headers.get("X-App-Token");
    if (!token || !env.APP_TOKEN || !constantTimeEqual(token, env.APP_TOKEN)) return null;
    return { userId: "app", tier: "free" };
  }
}
