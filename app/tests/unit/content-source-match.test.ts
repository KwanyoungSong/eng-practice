// TASK-007~009: 원문(20-prd §5, 21-lessons.md) 대조 — 문장 수·문장 원문·openingLine 일치
import { loadAllParsed } from "../../scripts/lesson-md";
import { readJson } from "../helpers/content";

const parsed = loadAllParsed();
const INDEX = readJson("index.json").lessons as string[];

describe("레슨 원문 대조", () => {
  it("원문 레슨 9개 = index.json 9개", () => {
    expect(parsed.map((p) => p.id).sort()).toEqual([...INDEX].sort());
  });
  it.each(parsed.map((p) => [p.id, p] as const))("%s", (id, p) => {
    const l = readJson(`lessons/${id}.json`);
    expect(l.title.ko).toBe(p.title);
    expect(l.modelDialogue).toHaveLength(p.modelDialogue.length);
    expect(l.modelDialogue.map((d: any) => d.en)).toEqual(p.modelDialogue.map((d) => d.en));
    expect(l.modelDialogue.map((d: any) => d.ko)).toEqual(p.modelDialogue.map((d) => d.ko));
    expect(l.shadowing).toHaveLength(8);
    expect(l.shadowing.map((s: any) => s.en)).toEqual(p.shadowing.map((s) => s.en));
    expect(l.shadowing.map((s: any) => s.tipKo)).toEqual(p.shadowing.map((s) => s.tipKo));
    expect(l.targetExpressions.map((t: any) => t.en)).toEqual(p.targetExpressions);
    expect(l.scenario.openingLine).toBe(p.openingLine);
    expect(l.scenario.aiRole.name).toBe(p.aiRoleName);
    expect(l.scenario.userGoalKo).toBe(p.userGoalKo);
    expect(l.scenario.successCriteria.map((c: any) => c.id)).toEqual(["C1", "C2", "C3", "C4"]);
    expect(l.modelDialogue[0].role).toBe("ai");
  });
  it("INT-TRV-01 샘플: PRD §5 고정값", () => {
    const l = readJson("lessons/INT-TRV-01.json");
    expect(l.scenario.openingLine).toBe("Good evening, front desk. This is Sam speaking. How can I help you?");
    expect(l.scenario.closingPrompt).toBe("Is there anything else I can help you with?");
    expect(l.modelDialogue).toHaveLength(6);
    expect(l.shadowing[0].aliases["512"]).toContain("five twelve");
  });
});
