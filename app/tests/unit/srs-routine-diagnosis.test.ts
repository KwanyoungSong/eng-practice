// TASK-013 srs / TASK-014 routine / TASK-015 diagnosis
import { addDays, diffDays, localDay } from "../../src/lib/date";
import { applyReview, initialSrs, isDue } from "../../src/lib/srs";
import { firstStep, nextStep, planRoutine, totalMinutes } from "../../src/lib/routine";
import { recommendLevel } from "../../src/lib/diagnosis";
import { loadDiagnosis, loadRoutine } from "../../src/content/source";

describe("srs", () => {
  it("생성 시 step 0, 내일", () => expect(initialSrs("2026-12-24")).toEqual({ intervalStep: 0, nextReviewDate: "2026-12-25" }));
  it("성공 연속: 1→3→7→14→30→30", () => {
    let day = "2026-01-01";
    let s = initialSrs(day);
    const gaps = [diffDays(s.nextReviewDate, day)];
    for (let k = 0; k < 5; k++) {
      day = s.nextReviewDate;
      s = applyReview(s, 90, day);
      gaps.push(diffDays(s.nextReviewDate, day));
    }
    expect(gaps).toEqual([1, 3, 7, 14, 30, 30]);
  });
  it("실패 시 step 0, 내일", () => {
    const s = applyReview({ intervalStep: 3, nextReviewDate: "2026-03-01" }, 79, "2026-03-01");
    expect(s).toMatchObject({ intervalStep: 0, nextReviewDate: "2026-03-02", success: false });
  });
  it("경계: 80은 성공", () => expect(applyReview(initialSrs("2026-01-01"), 80, "2026-01-02").success).toBe(true));
  it("월말·연말·윤년 경계", () => {
    expect(addDays("2026-01-31", 1)).toBe("2026-02-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-12-20", 14)).toBe("2027-01-03");
    expect(addDays("2026-02-15", 30)).toBe("2026-03-17");
  });
  it("isDue / localDay", () => {
    expect(isDue({ intervalStep: 0, nextReviewDate: "2026-12-24" }, "2026-12-24")).toBe(true);
    expect(isDue({ intervalStep: 0, nextReviewDate: "2026-12-25" }, "2026-12-24")).toBe(false);
    expect(localDay(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });
});

describe("routine", () => {
  const r = loadRoutine();
  it.each([
    ["BEG", 0], ["BEG", 3], ["INT", 0], ["INT", 3], ["ADV", 0], ["ADV", 3],
  ] as const)("%s 복습 %i개", (lv, due) => {
    const plan = planRoutine(r, lv, due);
    expect(plan).toHaveLength(6);
    expect(plan[0].skipped).toBe(due === 0);
    expect(firstStep(plan)).toBe(due === 0 ? "listen" : "review");
    expect(totalMinutes(plan)).toBe(due === 0 ? 15 - r.minutes[lv].review : 15);
    expect(nextStep(plan, "roleplay")).toBe("feedback");
    expect(nextStep(plan, "wrapup")).toBeNull();
  });
  it("레슨별 override 반영", () => expect(planRoutine(r, "INT", 1, { roleplay: 6 })[3].minutes).toBe(6));
});

describe("diagnosis", () => {
  const items = loadDiagnosis().items;
  const ids = items.map((i) => i.id);
  it("64개 응답 조합 전부 레벨 1개", () => {
    for (let mask = 0; mask < 64; mask++) {
      const ans = Object.fromEntries(ids.map((id, k) => [id, !!(mask & (1 << k))]));
      const r = recommendLevel(items, ans);
      expect(["BEG", "INT", "ADV"]).toContain(r.level);
      expect(r.evidence.length).toBeGreaterThan(0);
      expect(r.evidence.every((e) => e.level === r.level)).toBe(true);
    }
  });
  const A = (...yes: string[]) => Object.fromEntries(ids.map((id) => [id, yes.includes(id)]));
  it.each([
    [A(), "BEG"],
    [A("D1"), "BEG"],
    [A("D1", "D2"), "BEG"],
    [A("D1", "D2", "D3"), "INT"],
    [A("D1", "D2", "D3", "D5", "D6"), "INT"],
    [A("D1", "D2", "D3", "D4", "D5"), "ADV"],
    [A("D3", "D4", "D5", "D6"), "BEG"],
  ])("대표 케이스 %#", (ans, lv) => expect(recommendLevel(items, ans).level).toBe(lv));
  it("근거: 추천 레벨의 할 수 있다 문항", () => {
    expect(recommendLevel(items, A("D1", "D2", "D4")).evidence.map((e) => e.id)).toEqual(["D4"]);
    expect(recommendLevel(items, A()).evidence.map((e) => e.id)).toEqual(["D1"]);
  });
});
