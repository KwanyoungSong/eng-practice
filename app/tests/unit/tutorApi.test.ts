// TASK-030 TutorApiClient: 각 오류 코드 매핑, 오프라인 시 요청 안 함, 헤더·본문
import { TutorApiClient, TutorApiError, scenarioPayload } from "../../src/services/tutorApi";
import { BundledContentSource } from "../../src/content/source";

const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });
const err = (status: number, code: string, retryable: boolean) => json(status, { error: { code, message: "m", retryable } });

let lesson: any;
beforeAll(async () => (lesson = await new BundledContentSource().getLesson("INT-TRV-01")));

const mk = (fetchFn: jest.Mock, online = true) =>
  new TutorApiClient({ baseUrl: "https://p.test/", appToken: "tok", fetchFn, isOnline: async () => online });
const turnArgs = () => ({ lesson, level: "INT" as const, history: [{ speaker: "ai" as const, text: "Hi" }], userText: "Hello", turnIndex: 1 });
async function codeOf(p: Promise<unknown>) {
  try { await p; return "OK"; } catch (e) { return (e as TutorApiError).code; }
}

describe("TutorApiClient", () => {
  it("헤더·본문(텍스트만, goalStepsKo 제외)", async () => {
    const f = jest.fn(async () => json(200, { reply: "Hi", shouldEnd: false, clarification: false, sayThis: null }));
    const r = await mk(f).turn(turnArgs());
    expect(r.reply).toBe("Hi");
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://p.test/v1/chat/turn");
    expect(init.headers).toMatchObject({ "X-App-Token": "tok", "X-Client-Version": "1", "Content-Type": "application/json" });
    const body = JSON.parse(String(init.body));
    expect(Object.keys(body).sort()).toEqual(["history", "lessonId", "level", "scenario", "turnIndex", "userText"]);
    expect(body.scenario.goalStepsKo).toBeUndefined();
    expect(JSON.stringify(body)).not.toMatch(/audio|recording|file:\/\//i);
    expect(scenarioPayload(lesson)).not.toHaveProperty("goalStepsKo");
  });
  it.each([
    [400, "INVALID_REQUEST", false], [401, "UNAUTHORIZED", false], [413, "PAYLOAD_TOO_LARGE", false],
    [429, "RATE_LIMITED", true], [429, "QUOTA_EXCEEDED", false], [502, "UPSTREAM_ERROR", true],
    [502, "UPSTREAM_BAD_OUTPUT", true], [504, "UPSTREAM_TIMEOUT", true], [500, "INTERNAL", true],
  ])("HTTP %i %s 매핑", async (status, code, retryable) => {
    const f = jest.fn(async () => err(status, code, retryable));
    const e = (await mk(f).turn(turnArgs()).catch((x) => x)) as TutorApiError;
    expect(e).toBeInstanceOf(TutorApiError);
    expect([e.code, e.retryable]).toEqual([code, retryable]);
  });
  it("Retry-After 전달", async () => {
    const f = jest.fn(async () => json(429, { error: { code: "RATE_LIMITED", message: "", retryable: true } }, { "Retry-After": "12" }));
    expect(((await mk(f).turn(turnArgs()).catch((x) => x)) as TutorApiError).retryAfterSec).toBe(12);
  });
  it("오프라인이면 요청하지 않고 NETWORK_OFFLINE", async () => {
    const f = jest.fn();
    expect(await codeOf(mk(f, false).feedback({ lesson, level: "INT", history: [], hintsUsed: 0 }))).toBe("NETWORK_OFFLINE");
    expect(f).not.toHaveBeenCalled();
  });
  it("클라이언트 타임아웃 → UPSTREAM_TIMEOUT, 네트워크 예외 → UPSTREAM_ERROR", async () => {
    const hang = jest.fn((_u: string, init: RequestInit) => new Promise<Response>((_r, rej) => init.signal!.addEventListener("abort", () => rej(new Error("abort")))));
    const c = new TutorApiClient({ baseUrl: "https://p.test", appToken: "t", fetchFn: hang as any, isOnline: async () => true, timeouts: { turn: 20, hint: 20, feedback: 20 } });
    expect(await codeOf(c.turn(turnArgs()))).toBe("UPSTREAM_TIMEOUT");
    const boom = jest.fn(async () => { throw new TypeError("net"); });
    expect(await codeOf(mk(boom).turn(turnArgs()))).toBe("UPSTREAM_ERROR");
  });
  it("알 수 없는 오류 본문 → 상태 기반 코드", async () => {
    expect(await codeOf(mk(jest.fn(async () => json(503, { x: 1 }))).turn(turnArgs()))).toBe("INTERNAL");
  });
  it("hint·feedback 경로", async () => {
    const f = jest.fn(async () => json(200, { hints: [{ en: "a" }] }));
    await mk(f).hint({ lesson, level: "INT", koreanHelp: true, history: [] });
    expect((f.mock.calls[0] as any)[0]).toBe("https://p.test/v1/chat/hint");
    expect(JSON.parse((f.mock.calls[0] as any)[1].body).targetExpressions).toHaveLength(5);
  });
});

it("feedback 요청에 목표 표현 5개(en·ko)를 항상 보낸다 (iter-02 TASK-057)", async () => {
  const lesson = await new BundledContentSource().getLesson("INT-TRV-01");
  const fetchFn = jest.fn(async (_url: string, _init?: RequestInit) => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => ({}) }) as unknown as Response);
  const api = new TutorApiClient({ baseUrl: "https://p.test", appToken: "t", fetchFn, isOnline: async () => true });
  await api.feedback({ lesson, level: "INT", history: [], hintsUsed: 0 });
  const body = JSON.parse(String(fetchFn.mock.calls[0][1]!.body));
  expect(body.targetExpressions).toEqual(lesson.targetExpressions);
  expect(body.targetExpressions).toHaveLength(5);
});
