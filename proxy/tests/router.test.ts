// TASK-023 프록시 골격: 401·400(알 수 없는 필드·오디오 필드)·413·health, 무로그
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/router";
import { FakeProvider } from "../src/providers/fake";
import { NoopUsageMeter } from "../src/usage";
import worker from "../src/index";
import { ENV, req, turnBody } from "./fixtures";

const okTurn = { reply: "You'd like to change rooms? May I ask what the problem is?", shouldEnd: false, clarification: false, sayThis: null };
const mk = (fake = new FakeProvider(), extra = {}) => createApp({ provider: () => fake, ...extra });

afterEach(() => vi.restoreAllMocks());

describe("router", () => {
  it("GET /v1/health 200 (상류 호출 없음)", async () => {
    const fake = new FakeProvider();
    const res = await mk(fake).fetch(req("/v1/health"), ENV);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, version: "1" });
    expect(fake.calls).toHaveLength(0);
  });
  it("401: 토큰 없음/불일치", async () => {
    for (const h of [{ "X-App-Token": "" }, { "X-App-Token": "wrong" }]) {
      const res = await mk().fetch(req("/v1/health", undefined, h), ENV);
      expect(res.status).toBe(401);
      expect(await res.json()).toEqual({ error: { code: "UNAUTHORIZED", message: "Unauthorized", retryable: false } });
    }
  });
  it("400: 알 수 없는 필드", async () => {
    const res = await mk().fetch(req("/v1/chat/turn", turnBody({ extra: 1 })), ENV);
    expect(res.status).toBe(400);
    expect(((await res.json()) as any).error.code).toBe("INVALID_REQUEST");
  });
  it("400: 오디오 필드 거부 (텍스트만 전송, NFR-05a)", async () => {
    for (const f of [{ audio: "UklGRg==" }, { recordingUri: "file:///x.wav" }]) {
      const res = await mk().fetch(req("/v1/chat/turn", turnBody(f)), ENV);
      expect(res.status).toBe(400);
    }
  });
  it("400: JSON 아님 / userText 1000자 초과 / history 25줄 초과", async () => {
    expect((await mk().fetch(req("/v1/chat/turn", "not json"), ENV)).status).toBe(400);
    expect((await mk().fetch(req("/v1/chat/turn", turnBody({ userText: "a".repeat(1001) })), ENV)).status).toBe(400);
    const hist = Array.from({ length: 26 }, (_, i) => ({ speaker: i % 2 ? "user" : "ai", text: "x" }));
    expect((await mk().fetch(req("/v1/chat/turn", turnBody({ history: hist })), ENV)).status).toBe(400);
  });
  it("413: 32KB 초과", async () => {
    const big = JSON.stringify(turnBody({ pad: "x".repeat(33 * 1024) }));
    const res = await mk().fetch(req("/v1/chat/turn", big), ENV);
    expect(res.status).toBe(413);
    expect(((await res.json()) as any).error.code).toBe("PAYLOAD_TOO_LARGE");
  });
  it("404/405", async () => {
    expect((await mk().fetch(req("/v1/nope", {}), ENV)).status).toBe(404);
    expect((await mk().fetch(req("/v1/chat/turn"), ENV)).status).toBe(405);
  });
  it("usage.check → handler → usage.record 순서", async () => {
    const order: string[] = [];
    const usage = new NoopUsageMeter();
    vi.spyOn(usage, "check").mockImplementation(async () => (order.push("check"), { allowed: true }));
    vi.spyOn(usage, "record").mockImplementation(async () => void order.push("record"));
    const fake = new FakeProvider([() => (order.push("handler"), okTurn)]);
    const res = await mk(fake, { usage }).fetch(req("/v1/chat/turn", turnBody()), ENV);
    expect(res.status).toBe(200);
    expect(order).toEqual(["check", "handler", "record"]);
  });
  it("console 에 요청 본문·응답 본문이 나오지 않음", async () => {
    const spies = (["log", "info", "warn", "error", "debug"] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
    const app = createApp({ provider: () => new FakeProvider([okTurn, new Error("boom")]) });
    await app.fetch(req("/v1/chat/turn", turnBody()), ENV);
    await app.fetch(req("/v1/chat/turn", turnBody()), ENV);
    const out = spies.flatMap((s) => s.mock.calls.map((c) => c.map(String).join(" "))).join("\n");
    expect(out).toContain("/v1/chat/turn");
    expect(out).not.toMatch(/room 512|change room|front desk|May I ask/i);
  });
  it("Worker 기본 export: health", async () => {
    const res = await worker.fetch(req("/v1/health"), ENV);
    expect(res.status).toBe(200);
  });
});
