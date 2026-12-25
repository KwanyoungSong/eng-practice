// iter-04 TASK-090 끝내는 응답에는 물음표가 없다 (ADR-028, ISS-041) / TASK-091 피드백 프롬프트 문구 (ISS-044)
import { describe, expect, it } from "vitest";
import { createApp } from "../src/router";
import { FakeProvider } from "../src/providers/fake";
import { FINAL_GOODBYE, hasQuestion, removeQuestions } from "../src/handlers/turn";
import { buildFeedback, buildTurn } from "../src/prompts/build";
import { ENV, HISTORY, req, SCENARIO, turnBody } from "./fixtures";

const turn = async (turnIndex: number, text: string, shouldEnd: boolean) => {
  const fake = new FakeProvider([{ reply: text, shouldEnd, clarification: false, sayThis: null }]);
  const res = await createApp({ provider: () => fake, log: () => {} }).fetch(req("/v1/chat/turn", turnBody({ turnIndex })), ENV);
  expect([text, res.status]).toEqual([text, 200]);
  return (await res.json()) as { reply: string; shouldEnd: boolean };
};

describe("TASK-090 종료 응답 규칙", () => {
  it.each([
    [5, "Would you like a wake-up call? Good night!", true, "Good night!", true],
    [12, "Would you like a wake-up call? Good night!", true, "Good night!", true],
    [12, "Boarding starts at 1:50 p.m. Is there anything else I can help you with?", true, "Boarding starts at 1:50 p.m. Take care! Bye for now!", true],
    [12, "See you at 3 p.m. Is that fine?", true, "See you at 3 p.m.", true],
    [12, "Really? Take care!", true, "Take care!", true],
    [12, "Goodbye! Is your flight at 2:30 p.m. Pacific time?", true, "Goodbye!", true],
    [12, "Anything else?", false, FINAL_GOODBYE, true],
    [5, "Is that all? Anything else?", true, "Is that all? Anything else?", false],
    [5, "What's your room number?", false, "What's your room number?", false],
    [12, "We close at 9 p.m. on Friday. See you!", true, "We close at 9 p.m. on Friday. See you!", true],
  ])("턴 %i: %s (%s) → %s (%s)", async (n, text, end, outText, outEnd) => {
    expect(await turn(n, text, end)).toMatchObject({ reply: outText, shouldEnd: outEnd });
  });
  it.each([
    ["Goodbye! Is that okay, Mr. Kim?", "Goodbye!"], // 1 호칭
    ["Do we close at 9 p.m. on Friday? Bye!", "Bye!"], // 2 소문자·숫자로 이어짐
    ["Is it Gate A. 12 or 14? Bye!", "Bye!"],
    ["Is your flight at 2:30 p.m. Pacific time? Bye!", "Bye!"], // 3 의문문 + 약어
    ["Isn’t your flight at 2:30 p.m. Pacific time? Bye!", "Bye!"],
    ["Have you lived in the U.S. Virgin Islands? Bye!", "Bye!"],
    ["Have a good flight at 3 p.m. Need a cab?", "Have a good flight at 3 p.m."], // Have a … 는 의문문이 아니다
    ["Good night！ Anything else？", ""], // 전각 느낌표는 문장 끝으로 나누지 않는다: 질문이 남는 쪽으로는 틀리지 않음
    ["Good night! Anything else？", "Good night!"],
    ["", ""],
  ])("문장 나누기: %j → %j", (text, out) => expect(removeQuestions(text)).toBe(out));

  it("성질: 조각 2~3개의 모든 조합 × 5·12턴 — 끝내는 응답에는 물음표가 없고 비어 있지 않다", async () => {
    const parts = [
      "Good night!", "Take care, Mr. Kim.", "Bye for now", "Anything else?", "Is that okay, Dr. Lee?", "Boarding starts at 1:50 p.m.", "Is it at 6 a.m. Eastern time?",
      "He said “ready?”", "“Need a cab?”", "(Okay?!)", "Really?!", "pacific time？", "It's in the U.S.",
    ];
    const seps = [" ", "\n"];
    const texts: string[] = [];
    for (const a of parts) for (const b of parts) for (const s of seps) {
      texts.push(a + s + b);
      for (const c of parts) texts.push(a + s + b + s + c);
    }
    expect(texts.length).toBe(13 * 13 * 2 * 14);
    let ended = 0;
    for (const t of texts) for (const n of [5, 12]) {
      const r = await turn(n, t, true);
      if (n === 12) expect([t, r.shouldEnd]).toEqual([t, true]);
      if (!r.shouldEnd) expect(r.reply).toBe(t); // 끝내지 않으면 원래 응답 그대로
      else {
        ended++;
        if (hasQuestion(r.reply) || !r.reply.trim()) throw new Error(`턴 ${n}: ${JSON.stringify(t)} → ${JSON.stringify(r.reply)}`);
      }
    }
    expect(ended).toBeGreaterThan(texts.length);
  });
  it("프롬프트 ⑦절: open·closing에 우선순위 문장이 조기 종료 문장 바로 앞, final에는 없음", () => {
    const sys = (turnIndex: number) => buildTurn({ level: "BEG", scenario: SCENARIO, history: HISTORY.slice(0, 1), userText: "Hi", turnIndex }).systemInstruction;
    const line = "The next rule overrides every rule above about asking questions.";
    for (const n of [1, 9, 10, 11]) expect(sys(n)).toContain(`${line}\nIf you end the conversation in this reply ("shouldEnd": true)`);
    expect(sys(12)).not.toContain(line);
  });
});

describe("TASK-091 피드백 프롬프트", () => {
  it("뜻은 한국어로만 쓰라는 문장이 있다", () => {
    const p = buildFeedback({ level: "INT", scenario: SCENARIO, history: HISTORY, hintsUsed: 0 }).systemInstruction;
    expect(p).toContain('Write "meaningKo" in Korean only and never copy English words from "corrected" into it, except names.');
  });
});
