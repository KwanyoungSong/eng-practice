// tester iter-04: 끝내는 응답의 물음표 불변 조건을 구현과 다른 조각·무작위 조합으로 확인 (ISS-041, ADR-028), 정상 응답 보존, 503 처리 (ISS-056)
import { describe, expect, it } from "vitest";
import { createApp } from "../src/router";
import { FakeProvider } from "../src/providers/fake";
import { GeminiProvider } from "../src/providers/gemini";
import { ENV, req, turnBody } from "./fixtures";

const turn = async (turnIndex: number, text: string, shouldEnd: boolean) => {
  const fake = new FakeProvider([{ reply: text, shouldEnd, clarification: false, sayThis: null }]);
  const res = await createApp({ provider: () => fake, log: () => {} }).fetch(req("/v1/chat/turn", turnBody({ turnIndex })), ENV);
  expect([text, res.status]).toEqual([text, 200]);
  return (await res.json()) as { reply: string; shouldEnd: boolean };
};

describe("TC-P-40 끝내는 응답의 물음표 (ISS-041)", () => {
  it("developer 조합에 없는 약어·부호·공백 3000개 × 5·12턴: 물음표 0개, 빈 응답 0개", async () => {
    const parts = [
      "Prof. Lee will help.", "Is it with Prof. Lee?", "See you at approx. 5 p.m.", "Is it approx. 5 p.m. local time?", "Bye…", "So… is that all?", "Okay... anything else?", "Wait—really?",
      "It costs $3.50.", "Is it No. 5?", "e.g. a window seat?", "Goodbye!!", "What?!?!", "‘Ready?’", "[Anything else?]", "All set :)", "OK? OK.", "Thanks", "?", "Have you been to Washington D.C. before?", "1. Check in", "Bye.Is that all?",
    ];
    const seps = [" ", "  ", "\n", "\t", "\u00a0", ""];
    let seed = 41;
    const rnd = (n: number) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
    for (let k = 0; k < 3000; k++) {
      let t = parts[rnd(parts.length)];
      for (let j = 0, n = 1 + rnd(3); j < n; j++) t += seps[rnd(seps.length)] + parts[rnd(parts.length)];
      for (const n of [5, 12]) {
        const r = await turn(n, t, true);
        if (n === 12 && !r.shouldEnd) throw new Error(`12턴인데 끝나지 않음: ${JSON.stringify(t)}`);
        if (r.shouldEnd && (/[?？]/.test(r.reply) || !r.reply.trim())) throw new Error(`턴 ${n}: ${JSON.stringify(t)} → ${JSON.stringify(r.reply)}`);
      }
    }
  });
  it.each(["Goodbye, Dr. Lee. See you at 3 p.m.", "Bye… Take care!", "  Good night!\n Sleep well. ", "Gate 12. Boarding is at 1:50 p.m. Have a nice flight!"])("물음표가 없으면 글자 그대로: %j", async (t) => {
    for (const n of [5, 12]) expect(await turn(n, t, true)).toMatchObject({ reply: t, shouldEnd: true });
  });
  it("끝내지 않는 응답의 질문은 그대로 (REQ-008)", async () => {
    expect(await turn(11, "Sure. At 3 p.m. or 4 p.m.?", false)).toMatchObject({ reply: "Sure. At 3 p.m. or 4 p.m.?", shouldEnd: false });
  });
});

describe("TC-P-41 Gemini 503 (REQ-019, ISS-056)", () => {
  it("503 → 502 UPSTREAM_ERROR, 앱이 다시 시도할 수 있음(retryable)", async () => {
    let calls = 0;
    const provider = () => new GeminiProvider("K", async () => (calls++, new Response(JSON.stringify({ error: { code: 503, status: "UNAVAILABLE" } }), { status: 503 })));
    const res = await createApp({ provider, log: () => {} }).fetch(req("/v1/chat/turn", turnBody()), ENV);
    expect(res.status).toBe(502);
    expect(await res.json()).toMatchObject({ error: { code: "UPSTREAM_ERROR", retryable: true } });
    expect(calls).toBe(2); // 한 번만 다시 시도 (iter-05 ADR-036)
  });
});
