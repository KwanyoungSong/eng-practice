// 사용량 측정·한도 자리 (30-design §8, REQ-025 이후). 이번 반복: 항상 허용
import type { Principal } from "./auth";

export type UsageKind = "turn" | "hint" | "feedback";
export interface UsageMeter {
  check(p: Principal, kind: UsageKind): Promise<{ allowed: boolean; reason?: "DAILY_LIMIT" }>;
  record(p: Principal, kind: UsageKind, tokens?: { in: number; out: number }): Promise<void>;
}
export class NoopUsageMeter implements UsageMeter {
  async check() { return { allowed: true }; }
  async record() {}
}
