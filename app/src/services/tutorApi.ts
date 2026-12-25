// TASK-030 TutorApiClient: 헤더·타임아웃·오류 코드 매핑·오프라인 감지 (REQ-008, 019, NFR-08)
// 상용화 시 Authorization: Bearer <session> 헤더는 headers() 한곳에 추가한다 (30-design §8)
import * as Network from "expo-network";
import type { Lesson, Level } from "../content/schema";

/** 사용자 발화 상한. proxy/src/validate.ts 의 MAX_USER_TEXT 와 같은 값 (iter-03 ADR-017) */
export const MAX_USER_TEXT = 1000;

export type ApiErrorCode =
  | "INVALID_REQUEST" | "UNAUTHORIZED" | "PAYLOAD_TOO_LARGE" | "RATE_LIMITED" | "QUOTA_EXCEEDED"
  | "UPSTREAM_ERROR" | "UPSTREAM_BAD_OUTPUT" | "UPSTREAM_TIMEOUT" | "INTERNAL" | "NETWORK_OFFLINE";

const KNOWN: ApiErrorCode[] = ["INVALID_REQUEST", "UNAUTHORIZED", "PAYLOAD_TOO_LARGE", "RATE_LIMITED", "QUOTA_EXCEEDED", "UPSTREAM_ERROR", "UPSTREAM_BAD_OUTPUT", "UPSTREAM_TIMEOUT", "INTERNAL"];
const RETRYABLE: Record<ApiErrorCode, boolean> = {
  INVALID_REQUEST: false, UNAUTHORIZED: false, PAYLOAD_TOO_LARGE: false, RATE_LIMITED: true, QUOTA_EXCEEDED: false,
  UPSTREAM_ERROR: true, UPSTREAM_BAD_OUTPUT: true, UPSTREAM_TIMEOUT: true, INTERNAL: true, NETWORK_OFFLINE: true,
};

export class TutorApiError extends Error {
  constructor(public code: ApiErrorCode, public retryable = RETRYABLE[code], public retryAfterSec?: number) {
    super(code);
  }
}

export type HistoryItem = { speaker: "ai" | "user"; text: string };
export type ScenarioPayload = Omit<Lesson["scenario"], "goalStepsKo">;
export interface TurnResponse { reply: string; shouldEnd: boolean; clarification: boolean; sayThis: string | null }
export interface HintResponse { hints: { en: string; ko?: string }[] }
export interface FeedbackResponse {
  criteria: { id: string; met: boolean; quote: string | null }[];
  result: "success" | "almost" | "retry";
  goodPoint: { quote: string | null; explanationKo: string };
  corrections: { original: string; corrected: string; natural: string; meaningKo: string; explanationKo: string }[];
  noCorrectionAlternative: { en: string; explanationKo: string } | null;
}

/** 레슨 JSON scenario 에서 화면 전용 필드(goalStepsKo)를 뺀다 */
export function scenarioPayload(lesson: Lesson): ScenarioPayload {
  const { goalStepsKo: _omit, ...rest } = lesson.scenario;
  return rest;
}

export const CLIENT_TIMEOUTS = { turn: 10000, hint: 10000, feedback: 18000 }; // [가정] 30-design §11-9

const isUp = (s: Network.NetworkState) => !!s.isConnected && s.isInternetReachable !== false;

export async function defaultIsOnline(): Promise<boolean> {
  try {
    return isUp(await Network.getNetworkStateAsync());
  } catch {
    return true;
  }
}

/** 연결이 바뀔 때마다 알린다 (iter-04 ADR-030). 돌려준 함수로 구독을 끊는다 */
export function watchOnline(cb: (online: boolean) => void): () => void {
  const sub = Network.addNetworkStateListener((s) => cb(isUp(s)));
  return () => sub.remove();
}

type FetchFn = (input: string, init?: RequestInit) => Promise<Response>;
export interface TutorApiOptions { baseUrl: string; appToken: string; fetchFn?: FetchFn; isOnline?: () => Promise<boolean>; timeouts?: typeof CLIENT_TIMEOUTS }

export class TutorApiClient {
  private fetchFn: FetchFn;
  private isOnline: () => Promise<boolean>;
  private timeouts: typeof CLIENT_TIMEOUTS;
  constructor(private o: TutorApiOptions) {
    this.fetchFn = o.fetchFn ?? ((i, init) => fetch(i, init));
    this.isOnline = o.isOnline ?? defaultIsOnline;
    this.timeouts = o.timeouts ?? CLIENT_TIMEOUTS;
  }

  private headers() {
    return { "Content-Type": "application/json", "X-App-Token": this.o.appToken, "X-Client-Version": "1" };
  }

  private async post<T>(path: string, body: unknown, timeoutMs: number): Promise<T> {
    if (!(await this.isOnline())) throw new TutorApiError("NETWORK_OFFLINE");
    if (!this.o.baseUrl) throw new TutorApiError("INVALID_REQUEST", false); // [가정] 프록시 URL 미설정
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    let res: Response;
    try {
      res = await this.fetchFn(`${this.o.baseUrl.replace(/\/$/, "")}${path}`, { method: "POST", headers: this.headers(), body: JSON.stringify(body), signal: ctrl.signal });
    } catch {
      if (ctrl.signal.aborted) throw new TutorApiError("UPSTREAM_TIMEOUT");
      throw new TutorApiError((await this.isOnline()) ? "UPSTREAM_ERROR" : "NETWORK_OFFLINE");
    } finally {
      clearTimeout(timer);
    }
    const data = (await res.json().catch(() => null)) as any;
    if (!res.ok) {
      const code: ApiErrorCode = KNOWN.includes(data?.error?.code) ? data.error.code : res.status >= 500 ? "INTERNAL" : "INVALID_REQUEST";
      const ra = res.headers.get("Retry-After");
      throw new TutorApiError(code, typeof data?.error?.retryable === "boolean" ? data.error.retryable : RETRYABLE[code], ra ? Number(ra) : undefined);
    }
    if (!data) throw new TutorApiError("UPSTREAM_BAD_OUTPUT");
    return data as T;
  }

  turn(p: { lesson: Lesson; level: Level; history: HistoryItem[]; userText: string; turnIndex: number }) {
    return this.post<TurnResponse>(
      "/v1/chat/turn",
      { lessonId: p.lesson.id, level: p.level, scenario: scenarioPayload(p.lesson), history: p.history, userText: p.userText, turnIndex: p.turnIndex },
      this.timeouts.turn,
    );
  }
  hint(p: { lesson: Lesson; level: Level; koreanHelp: boolean; history: HistoryItem[] }) {
    return this.post<HintResponse>(
      "/v1/chat/hint",
      { lessonId: p.lesson.id, level: p.level, koreanHelp: p.koreanHelp, scenario: scenarioPayload(p.lesson), targetExpressions: p.lesson.targetExpressions, history: p.history },
      this.timeouts.hint,
    );
  }
  feedback(p: { lesson: Lesson; level: Level; history: HistoryItem[]; hintsUsed: number }) {
    return this.post<FeedbackResponse>(
      "/v1/feedback",
      { lessonId: p.lesson.id, level: p.level, scenario: scenarioPayload(p.lesson), targetExpressions: p.lesson.targetExpressions, history: p.history, hintsUsed: p.hintsUsed },
      this.timeouts.feedback,
    );
  }
}
