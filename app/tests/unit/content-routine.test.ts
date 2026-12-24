// TASK-010: diagnosis.json·routine.json
import { loadDiagnosis, loadRoutine } from "../../src/content/source";

it("routine: 레벨별 합 15분, 단계 6개 whyKo", () => {
  const r = loadRoutine();
  for (const lv of ["BEG", "INT", "ADV"] as const) expect(Object.values(r.minutes[lv]).reduce((a, b) => a + b, 0)).toBe(15);
  expect(r.steps.map((s) => s.whyKo.length > 0)).toEqual(Array(6).fill(true));
  expect(r.minutes.ADV.roleplay).toBe(7);
  expect(r.minutes.BEG.listen + r.minutes.BEG.shadow).toBeGreaterThan(r.minutes.INT.listen + r.minutes.INT.shadow);
});
it("diagnosis: 6문항, 레벨당 2", () => {
  const d = loadDiagnosis();
  expect(d.items).toHaveLength(6);
  expect(d.items.filter((i) => i.level === "INT")).toHaveLength(2);
});
