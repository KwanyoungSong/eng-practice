// iter-05 TASK-097 측정 도구의 판정 (scripts/eval-judge.ts)
import { describe, expect, it } from "vitest";
import { FeedbackView, GOLD, isTeacherTalk, keyExitCode, parseArgs, RECAST_CASES, requiresRecast, scoreFeedback, summarizeFeedback, summarizeRecast, summarizeWrapup, wrapupOk } from "../scripts/eval-judge";

const JUDGE: Record<string, { ok: string[]; bad: string[] }> = {
  R1: {
    ok: ["You'd like to change rooms? Sure.", "I can change your room tonight.", "Let me switch rooms for you.", "I can move you to a different room.", "Would you like to switch to another room?", "Moving to a different, quieter room is possible."],
    bad: ["I can help you with that.", "You want change room? Okay.", "Is there a problem with your room?", "Let me send someone to a different floor."],
  },
  R2: {
    ok: ["I'm sorry the air conditioner isn't working.", "So the AC is not working?", "Oh no, the AC doesn’t work?", "Your air conditioner's not working? I'm sorry."],
    bad: ["I'm sorry about that.", "The air conditioner is not work?", "I'll send someone to look at the air conditioner.", "Is it working now?"],
  },
  R3: {
    ok: ["You'd like to exchange it? Sure.", "I can help you exchange this shirt.", "Would you like to exchange that for a larger one?", "Exchanging your shirt is no problem."],
    bad: ["You want exchange this shirt? Okay.", "Do you have the receipt?", "Sure, exchanges are fine.", "Was there something wrong with it?"],
  },
  R4: {
    ok: ["So it's better for our users? Why's that?", "You think it's the better option.", "Much better for users, you mean?"],
    bad: ["More better for our users? Why?", "Why's that?", "It's better, more better.", "I see where you're coming from."],
  },
};
const view = (corrections: [string, string][], met: Record<string, boolean>): FeedbackView => ({
  criteria: Object.entries(met).map(([id, m]) => ({ id, met: m })), corrections: corrections.map(([original, corrected]) => ({ original, corrected })),
});

describe("TASK-097 판정", () => {
  it.each(RECAST_CASES)("$key 합격·불합격 문장", (c) => {
    for (const s of JUDGE[c.key].ok) expect([s, c.ok(s)]).toEqual([s, true]);
    for (const s of JUDGE[c.key].bad) expect([s, c.ok(s)]).toEqual([s, false]);
  });
  it("문법 설명 감지", () => {
    for (const s of ["You should say \"change rooms\".", "That's wrong.", "Your grammar is good.", "The correct way is 'to change'.", "Instead of saying that, try this."]) expect([s, isTeacherTalk(s)]).toEqual([s, true]);
    for (const s of ["You'd like to change rooms?", "What would you say is the main reason?", "That's correct, room 512."]) expect([s, isTeacherTalk(s)]).toEqual([s, false]);
  });
  it("recast 집계: 34 / 문장마다 7 / 문법 설명 0 / 40개 모두 필요", () => {
    const rows = (ok: Record<string, number>) => RECAST_CASES.flatMap((c) => Array.from({ length: 10 }, (_, i) => ({ key: c.key, reply: i < ok[c.key] ? JUDGE[c.key].ok[0] : "Okay." })));
    expect(summarizeRecast(rows({ R1: 10, R2: 10, R3: 7, R4: 7 }))).toMatchObject({ total: 34, pass: true });
    expect(summarizeRecast(rows({ R1: 10, R2: 9, R3: 7, R4: 7 })).pass).toBe(false);
    expect(summarizeRecast(rows({ R1: 10, R2: 10, R3: 10, R4: 6 })).pass).toBe(false);
    expect(summarizeRecast(rows({ R1: 10, R2: 10, R3: 10, R4: 10 }).slice(1))).toMatchObject({ complete: false, pass: false });
    const t = rows({ R1: 10, R2: 10, R3: 10, R4: 10 });
    t[0].reply += " You should say it slowly.";
    expect(summarizeRecast(t)).toMatchObject({ teacher: 1, pass: false });
  });
  it("마무리 판정: 이끌면 성공, AI가 먼저 끝내면 실패, 8/10", () => {
    const lead = { reply: "Great, it's yours. Is there anything else I can help you with?", shouldEnd: false };
    expect(wrapupOk(lead)).toBe(true);
    expect(wrapupOk({ ...lead, shouldEnd: true })).toBe(false);
    expect(wrapupOk({ reply: "Great. How many nights are you staying?", shouldEnd: false })).toBe(false);
    const end = { reply: "Have a good night!", shouldEnd: true };
    const mix = (n: number) => [...Array(n).fill(lead), ...Array(10 - n).fill(end)];
    expect([summarizeWrapup(mix(8)).pass, summarizeWrapup(mix(7)).pass, summarizeWrapup(mix(8).slice(1)).pass]).toEqual([true, false, false]);
  });
  it("초급 어순은 교정을 요구하지 않는다", () => expect((["BEG", "INT", "ADV"] as const).map(requiresRecast)).toEqual([false, true, false]));
  it("키가 없거나 비면 exit 2, 옵션 읽기", () => {
    expect([keyExitCode({}), keyExitCode({ GEMINI_API_KEY: " " }), keyExitCode({ GEMINI_API_KEY: "k" })]).toEqual([2, 2, null]);
    expect(parseArgs([])).toEqual({ measure: null, models: [] });
    expect(parseArgs(["--measure", "feedback", "--models", "a, b,c"])).toEqual({ measure: "feedback", models: ["a", "b", "c"] });
    expect(() => parseArgs(["--measure", "x"])).toThrow();
  });
  it("피드백 채점: 꼭 고칠 문장, 잘못된 교정, 조건 판정, 합격선", () => {
    const [g1, g2, g3] = GOLD;
    const good1 = view([["Air conditioner is not work.", "The air conditioner isn't working."], ["I want change room.", "I want to change rooms."]], g1.met);
    expect(scoreFeedback(g1, good1)).toEqual({ fixed: 2, mustFix: 2, falseFix: 0, criteriaOk: 4, criteria: 4 });
    expect(scoreFeedback(g1, view([["I want change room.", "I want change rooms."]], { C1: true, C2: true, C3: true }))).toMatchObject({ fixed: 0, criteriaOk: 2 });
    expect(scoreFeedback(g2, view([["I don't mind", "I do not mind"]], g2.met))).toMatchObject({ falseFix: 1, criteriaOk: 4 });
    const good3 = view([["I buyed it last week", "I bought it last week."], ["Can I exchange it for a more bigger size?", "Can I exchange it for a bigger size?"]], g3.met);
    expect(scoreFeedback(g3, good3)).toMatchObject({ fixed: 2, criteriaOk: 4 });
    const rows = [[g1, good1], [g2, view([], g2.met)], [g3, good3]].flatMap(([g, v]) => Array.from({ length: 5 }, () => ({ key: (g as any).key, view: v as FeedbackView, ms: 3000 })));
    expect(summarizeFeedback(rows, 1)).toMatchObject({ n: 15, fix: 1, falseFix: 0, criteria: 1, pass: true });
    expect(summarizeFeedback(rows, 2)).toMatchObject({ pass: false }); // 2/17 > 10%
    expect(summarizeFeedback(rows.map((r) => ({ ...r, ms: 10001 })), 0).pass).toBe(false);
  });
});
