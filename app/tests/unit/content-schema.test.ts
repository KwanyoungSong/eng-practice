// TASK-006: 검증 규칙별 실패 픽스처 (≥10) + BundledContentSource
import { validateContent } from "../../src/content/validate";
import { BundledContentSource, lessonsFor } from "../../src/content/source";
import { clone, loadContentFiles } from "../helpers/content";

const base = loadContentFiles();
const L = "INT-TRV-01";
function withLesson(mut: (l: any) => void, file = L) {
  const f = clone(base);
  mut(f.lessons[file]);
  return validateContent(f);
}

describe("validateContent", () => {
  it("현재 번들 콘텐츠는 오류 0건", () => expect(validateContent(base)).toEqual([]));

  const cases: [string, (l: any) => void, RegExp][] = [
    ["schemaVersion 다름", (l) => (l.schemaVersion = 2), /schemaVersion/],
    ["shadowing 7개", (l) => l.shadowing.pop(), /shadowing/],
    ["targetExpressions 4개", (l) => l.targetExpressions.pop(), /targetExpressions/],
    ["modelDialogue 3줄", (l) => (l.modelDialogue = l.modelDialogue.slice(0, 3)), /modelDialogue/],
    ["modelDialogue 9줄", (l) => (l.modelDialogue = [...l.modelDialogue, ...l.modelDialogue.slice(0, 3)]), /modelDialogue/],
    ["successCriteria id 중복", (l) => (l.scenario.successCriteria[1].id = "C1"), /중복/],
    ["successMin > 조건 수", (l) => (l.scenario.judgement.successMin = 5), /successMin/],
    ["almostMin >= successMin", (l) => (l.scenario.judgement.almostMin = 4), /almostMin/],
    ["en에 한글", (l) => (l.shadowing[0].en = "Hi 안녕"), /한글/],
    ["openingLine에 한글", (l) => (l.scenario.openingLine = "안녕하세요"), /한글/],
    ["closingPrompt에 한글", (l) => (l.scenario.closingPrompt = "끝"), /한글/],
    ["speaker에 한글", (l) => (l.modelDialogue[0].speaker = "직원"), /한글/],
    ["level과 id 접두 불일치", (l) => (l.level = "BEG"), /id 접두/],
    ["situation과 id 불일치", (l) => (l.situation = "BIZ"), /id 상황/],
    ["알 수 없는 필드", (l) => (l.extra = 1), /extra|Unrecognized/i],
    // iter-02 §5.3 추가 규칙 1~5
    ["목표 표현 뜻 없음", (l) => delete l.targetExpressions[0].ko, /targetExpressions/],
    ["목표 표현 뜻에 한글 없음", (l) => (l.targetExpressions[0].ko = "hello"), /한국어 뜻/],
    ["wildcards가 문장에 없음", (l) => (l.shadowing[1].wildcards = ["Jihoon"]), /wildcards "Jihoon"/],
    ["aliases 키가 문장에 없음", (l) => (l.shadowing[1].aliases = { iced: ["ice"] }), /aliases "iced"/],
    ["wildcards와 aliases에 같은 단어", (l) => (l.shadowing[0].wildcards = ["512"]), /함께/],
    ["모범 대화가 질문으로 끝남", (l) => (l.modelDialogue.at(-1).en = "Which gate is it?"), /마지막 줄/],
    ["aiRules에 마무리 유도 시점", (l) => l.scenario.aiRules.push("10턴이 되도록 C4가 없으면 마무리를 유도"), /마무리 유도/],
    ["잘못된 id 형식", (l) => (l.id = "INT-TRV-1"), /id/],
  ];
  it.each(cases)("실패: %s", (_n, mut, re) => {
    const errs = withLesson(mut);
    expect(errs.length).toBeGreaterThan(0);
    expect(errs.join("\n")).toMatch(re);
  });

  it("실패: id가 파일명과 다름", () => {
    const f = clone(base);
    f.lessons["INT-TRV-02"] = f.lessons[L];
    delete f.lessons[L];
    expect(validateContent(f).join("\n")).toMatch(/파일명|레슨 파일이 없습니다/);
  });
  it("실패: index.json에 있는 ID의 파일이 없음", () => {
    const f = clone(base);
    (f.index as any).lessons.push("ADV-TRV-02");
    expect(validateContent(f).join("\n")).toMatch(/ADV-TRV-02 레슨 파일이 없습니다/);
  });
  it("실패: 9칸 중 한 칸이 비면", () => {
    const f = clone(base);
    (f.index as any).lessons = (f.index as any).lessons.filter((id: string) => id !== "ADV-DAY-01");
    expect(validateContent(f).join("\n")).toMatch(/ADV×DAY/);
  });
  it("실패: 진단 문항 레벨 분포", () => {
    const f = clone(base);
    (f.diagnosis as any).items[0].level = "ADV";
    expect(validateContent(f).join("\n")).toMatch(/레벨\(BEG\)당 2개/);
  });
  it("실패: 루틴 합계 15분 아님", () => {
    const f = clone(base);
    (f.routine as any).minutes.INT.roleplay = 6;
    expect(validateContent(f).join("\n")).toMatch(/INT 루틴 합계/);
  });
});

describe("BundledContentSource", () => {
  const src = new BundledContentSource();
  it("9개 레슨 목록, 9칸 각각 ≥1", async () => {
    const all = await src.listLessons();
    expect(all).toHaveLength(9);
    for (const lv of ["BEG", "INT", "ADV"] as const)
      for (const si of ["BIZ", "DAY", "TRV"] as const) expect(lessonsFor(all, lv, si).length).toBeGreaterThanOrEqual(1);
  });
  it("getLesson은 스키마 검증된 레슨을 반환, 없는 ID는 오류", async () => {
    expect((await src.getLesson(L)).scenario.aiRole.name).toBe("Sam");
    await expect(src.getLesson("ADV-TRV-09")).rejects.toThrow();
  });
});
