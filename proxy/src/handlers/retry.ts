// AI 호출 재시도 (iter-05 ADR-036, 30-design §6.1): 전체 시간 상한 안에서, 원인이 무엇이든 요청 하나에 합쳐서 1번만 다시 한다.
import { ApiError } from "../errors";
import { ProviderError } from "../providers/llm";

export interface RetryBudget { totalMs: number; firstMs: number }
export interface RetryDeps { now(): number; sleep(ms: number): Promise<void> }

/** 앱 제한(turn·hint 10초, feedback 18초)보다 먼저 끝나야 한다. [가정] 30-design §11-4 */
export const BUDGETS = {
  turn: { totalMs: 8500, firstMs: 5000 },
  hint: { totalMs: 8500, firstMs: 5000 },
  feedback: { totalMs: 15000, firstMs: 9000 },
} satisfies Record<string, RetryBudget>;
/** 1차가 실패했을 때 남은 시간이 이보다 적으면 다시 하지 않는다 */
export const MIN_RETRY_MS = 2500;
export const RETRY_PAUSE_MS = 300;

export const realRetryDeps: RetryDeps = { now: () => Date.now(), sleep: (ms) => new Promise((r) => setTimeout(r, ms)) };

/** 한국어가 섞인 응답. 재시도 1번에 포함된다 */
export class KoreanReplyError extends ApiError {
  constructor() {
    super("UPSTREAM_BAD_OUTPUT", "Reply contained Korean");
  }
}

function canRetry(e: unknown): boolean {
  if (e instanceof KoreanReplyError) return true;
  if (!(e instanceof ProviderError)) return false;
  if (e.upstreamStatus !== undefined && e.upstreamStatus < 500) return false; // 4xx 는 다시 해도 같다
  return e.code === "UPSTREAM_ERROR" || e.code === "UPSTREAM_TIMEOUT";
}

/** callOnce(제한 시간, 앞 시도의 오류). 두 번 다 실패하면 마지막 오류를 던진다 */
export async function withRetry<T>(callOnce: (timeoutMs: number, prev?: unknown) => Promise<T>, budget: RetryBudget, deps: RetryDeps = realRetryDeps): Promise<T> {
  const deadline = deps.now() + budget.totalMs;
  try {
    return await callOnce(budget.firstMs);
  } catch (e) {
    if (!canRetry(e) || deadline - deps.now() < MIN_RETRY_MS) throw e;
    await deps.sleep(RETRY_PAUSE_MS);
    return callOnce(Math.max(1, deadline - deps.now()), e);
  }
}
