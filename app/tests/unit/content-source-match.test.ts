// TASK-007~009: 원문(20-prd §5, 21-lessons.md)에 iter-02 패치(21-lessons-patch.md)를 덮은 값과 대조
import * as fs from "node:fs";
import { applyPatch, loadAllParsed, loadSource, PATCH_FILE } from "../../scripts/lesson-md";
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
    expect(l.targetExpressions.map((t: any) => t.ko)).toEqual(p.targetKo);
    expect(l.scenario.closingPrompt).toBe(p.closingPrompt);
    expect(l.modelDialogue.map((d: any) => d.speaker)).toEqual(p.modelDialogue.map((d) => d.speaker));
    for (const [i, w] of Object.entries(p.wildcards)) expect(l.shadowing[i].wildcards).toEqual(w);
    for (const [i, a] of Object.entries(p.aliases)) expect(l.shadowing[i].aliases).toMatchObject(a);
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

// TASK-060 패치 파이프라인
describe("21-lessons-patch 적용", () => {
  const source = loadSource();
  const patch = fs.readFileSync(PATCH_FILE, "utf8");
  const drop = (re: RegExp) => patch.split("\n").filter((l) => !re.test(l)).join("\n");
  it("패치에 적힌 값이 JSON에 들어감 (고정값)", () => {
    expect(readJson("lessons/BEG-DAY-01.json").scenario.closingPrompt).toBe("Okay, will that be cash or card?");
    expect(readJson("lessons/BEG-BIZ-01.json").shadowing[2].wildcards).toEqual(["Jihoon"]);
    expect(readJson("lessons/BEG-TRV-01.json").shadowing[1].wildcards).toEqual(["Los Angeles"]);
    expect(readJson("lessons/ADV-BIZ-01.json").shadowing[5].aliases).toEqual({ upfront: ["up front"] });
    expect(readJson("lessons/INT-TRV-01.json").targetExpressions[2].ko).toBe("방을 바꿀 수 있을까요?");
  });
  it("모든 레슨: 사용자 화자 You, aiRules에 마무리 유도 문장 없음", () => {
    for (const id of INDEX) {
      const l = readJson(`lessons/${id}.json`);
      for (const d of l.modelDialogue) expect(d.speaker === "You").toBe(d.role === "user");
      expect(l.scenario.aiRules.join(" ")).not.toContain("마무리를 유도");
    }
  });
  it("행이 모자라면 오류: A절 1행, B절 1행, C절 필수 레슨", () => {
    expect(() => applyPatch(source, drop(/^\| INT-BIZ-01 \| 3 \|/))).toThrow(/INT-BIZ-01: 뜻이 없는 목표 표현 1개/);
    expect(() => applyPatch(source, drop(/^\| BEG-DAY-01 \| Okay, will/))).toThrow(/BEG-DAY-01: closingPrompt/);
    expect(() => applyPatch(source, patch.replace("### C. BEG-TRV-01", "### X"))).toThrow(/BEG-TRV-01 모범 대화/);
  });
  it("영어 문구·열 순서·문장에 없는 표기는 오류", () => {
    expect(() => applyPatch(source, patch.replace("| 1 | Nice to meet you. |", "| 1 | Nice to see you. |"))).toThrow(/영어가 원문/);
    expect(() => applyPatch(source, patch.replace("| 레슨 ID | # | 영어 |", "| 레슨 ID | 영어 | # |"))).toThrow(/표의 열/);
    expect(() => applyPatch(source, patch.replace("| wildcard | Jihoon |", "| wildcard | Minsu |"))).toThrow(/문장에 없습니다/);
  });
});
