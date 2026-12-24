// tester (iter-01 5단계) 독립 검증 — 판단 기준: 20-prd REQ 수용 기준, 30-design TASK 완료 기준.
// 구현 쪽 테스트와 별개로, PRD 문장을 그대로 옮긴 기대값(오라클)으로 검증한다.
import { compareSentence, verdictOf, splitSentence } from "../../src/lib/compare/align";
import { normalizeTokens } from "../../src/lib/compare/normalize";
import { applyReview, initialSrs, INTERVALS } from "../../src/lib/srs";
import { addDays } from "../../src/lib/date";
import { recommendLevel } from "../../src/lib/diagnosis";
import { planRoutine, firstStep, nextStep, totalMinutes } from "../../src/lib/routine";
import { cardCandidates } from "../../src/lib/cards";
import { median, p90 } from "../../src/lib/latency";
import { wipeAll, USER_TABLES, openAppDb } from "../../src/data/db";
import { openRepos } from "../../src/data/repos";
import { levelDefaults } from "../../src/data/repos/settings";
import { scenarioPayload } from "../../src/services/tutorApi";
import { BundledContentSource, lessonsFor, loadDiagnosis, loadRoutine } from "../../src/content/source";
import { validateContent } from "../../src/content/validate";
import { freshRepos, resetDbs } from "../helpers/db";
import { loadContentFiles, clone } from "../helpers/content";
import type { Lesson, Level } from "../../src/content/schema";

const src = new BundledContentSource();
const LEVELS: Level[] = ["BEG", "INT", "ADV"];
const SITS = ["BIZ", "DAY", "TRV"] as const;
afterEach(() => resetDbs());

async function allLessons(): Promise<Lesson[]> {
  const files = loadContentFiles();
  return Object.keys(files.lessons).map((id) => files.lessons[id] as Lesson);
}

// ───────────── REQ-003 / S1: 9칸 레슨 ─────────────
describe("TC-003 레슨 목록 (REQ-003, S1)", () => {
  it("TC-003-01 정상: 3레벨×3상황 9칸 모두 레슨 ≥1개가 열린다", async () => {
    const ls = await allLessons();
    for (const lv of LEVELS)
      for (const st of SITS) expect(ls.filter((l) => l.level === lv && l.situation === st).length).toBeGreaterThanOrEqual(1);
  });
  it("TC-003-02 경계: 레슨마다 따라 하기 8문장, 모범 대화 4~8줄, 목표 표현 5개, maxTurns ≤ 12 (PRD §3·§4)", async () => {
    for (const l of await allLessons()) {
      expect(l.shadowing).toHaveLength(8);
      expect(l.modelDialogue.length).toBeGreaterThanOrEqual(4);
      expect(l.modelDialogue.length).toBeLessThanOrEqual(8);
      expect(l.targetExpressions).toHaveLength(5);
      expect(l.scenario.maxTurns).toBeLessThanOrEqual(12);
      expect(l.scenario.openingLine).not.toMatch(/[가-힣]/);
    }
  });
  it("TC-003-03 오류: index.json에 없는 레슨 파일이 끼거나 칸이 비면 검증 실패", () => {
    const files = clone(loadContentFiles());
    delete (files.lessons as any)["ADV-TRV-01"];
    const errs = validateContent(files);
    expect(errs.some((e) => e.includes("ADV-TRV-01"))).toBe(true);
    expect(errs.some((e) => e.includes("9칸"))).toBe(true);
  });
  it("TC-003-04 BundledContentSource가 레벨×상황마다 레슨을 돌려준다", async () => {
    const all = await src.listLessons();
    expect(all).toHaveLength(9);
    for (const lv of LEVELS) for (const st of SITS) expect(lessonsFor(all, lv, st).length).toBeGreaterThanOrEqual(1);
  });
});

// ───────────── REQ-006 / §5.3: 단어 비교 판정 ─────────────
describe("TC-006 따라 하기 판정 (REQ-006, PRD §5.3)", () => {
  it("TC-006-01 정상: 9개 레슨 72문장 모두, 목표 문장을 그대로 말하면 100% 통과", async () => {
    for (const l of await allLessons())
      for (const s of l.shadowing) {
        const r = compareSentence(s.en, s.en, s.aliases);
        expect({ id: l.id, en: s.en, score: r.score }).toEqual({ id: l.id, en: s.en, score: 100 });
        expect(r.verdict).toBe("pass");
      }
  });
  it("TC-006-02 정상: STT 전형 출력(소문자·문장부호 없음)도 100%", async () => {
    for (const l of await allLessons())
      for (const s of l.shadowing) {
        const stt = s.en.toLowerCase().replace(/[^a-z0-9'\s:-]/g, " ");
        expect({ en: s.en, score: compareSentence(s.en, stt, s.aliases).score }).toEqual({ en: s.en, score: 100 });
      }
  });
  it('TC-006-03 정상: "512" = "five twelve" (PRD §5.3 명시)', () => {
    const files = loadContentFiles();
    const s = (files.lessons["INT-TRV-01"] as Lesson).shadowing[0];
    expect(compareSentence(s.en, "hi I'm in room five twelve and there's a problem with my room", s.aliases).score).toBe(100);
  });
  it("TC-006-04 경계: 10단어 문장에서 8/10=80 통과, 7/10=70 권장, 6/10=60 권장, 5/10=50 다시", () => {
    const t = "one two three four five six seven eight nine ten";
    const say = (k: number) => t.split(" ").map((w, i) => (i < k ? w : "x")).join(" ");
    expect(compareSentence(t, say(8))).toMatchObject({ score: 80, verdict: "pass" });
    expect(compareSentence(t, say(7))).toMatchObject({ score: 70, verdict: "almost" });
    expect(compareSentence(t, say(6))).toMatchObject({ score: 60, verdict: "almost" });
    expect(compareSentence(t, say(5))).toMatchObject({ score: 50, verdict: "retry" });
    expect([verdictOf(80), verdictOf(79), verdictOf(60), verdictOf(59)]).toEqual(["pass", "almost", "almost", "retry"]);
  });
  it("TC-006-05 경계: 대소문자·문장부호 무시, 축약형 동치(isn't = is not)", () => {
    expect(compareSentence("The air conditioner isn't working.", "THE AIR CONDITIONER IS NOT WORKING").score).toBe(100);
    expect(compareSentence("I'd really appreciate it.", "i would really appreciate it").score).toBe(100);
  });
  it("TC-006-06 오류: 빈 인식 → 0%, 다시 해 보기 + 모든 단어 missing 표시", () => {
    const r = compareSentence("Can I pay by card?", "");
    expect(r.score).toBe(0);
    expect(r.verdict).toBe("retry");
    expect(r.words.every((w) => w.status === "missing")).toBe(true);
  });
  it("TC-006-07 오류: 빠진 단어·다른 단어가 구분돼 강조된다", () => {
    const r = compareSentence("Can I have a window seat?", "can I have the window");
    const st = Object.fromEntries(r.words.map((w) => [w.text, w.status]));
    expect(st["a"]).toBe("substituted");
    expect(st["seat?"]).toBe("missing");
    expect(st["window"]).toBe("match");
  });
  it("TC-006-08 경계: <60%일 때 앞/뒤 두 덩어리 분할이 비지 않는다 (2단어 문장 포함)", () => {
    expect(splitSentence("Hot, please.")).toEqual(["Hot,", "please."]);
    const [a, b] = splitSentence("Would it be possible to switch to a different room?");
    expect(a.length && b.length).toBeTruthy();
  });
  it("TC-006-09 [ISS-003 근거] 사용자가 자기 이름으로 바꿔 말하면(Jihoon→Minsu) 6단어 문장이 83%로 떨어지고, 'ice'(iced)는 동치 처리 안 됨", () => {
    expect(compareSentence("I'm Jihoon from the marketing team.", "I'm Minsu from the marketing team").score).toBeLessThan(100);
    expect(normalizeTokens("ice latte")).not.toEqual(normalizeTokens("iced latte"));
  });
});

// ───────────── REQ-014: SRS ─────────────
describe("TC-014 간격 반복 (REQ-014)", () => {
  it("TC-014-01 정상: 생성 → 내일, 이후 성공마다 1→3→7→14→30일", () => {
    let s = initialSrs("2026-12-24");
    expect(s.nextReviewDate).toBe("2026-12-25");
    const gaps: number[] = [];
    let today = s.nextReviewDate;
    for (let k = 0; k < 5; k++) {
      const n = applyReview(s, 100, today);
      const gap = Math.round((Date.parse(n.nextReviewDate) - Date.parse(today)) / 86400000);
      gaps.push(gap);
      s = n;
      today = n.nextReviewDate;
    }
    expect([1, ...gaps]).toEqual([1, 3, 7, 14, 30, 30]);
    expect(INTERVALS).toEqual([1, 3, 7, 14, 30]);
  });
  it("TC-014-02 경계: 일치율 80 = 성공, 79 = 실패(내일)", () => {
    const s = { intervalStep: 2, nextReviewDate: "2026-12-24" };
    expect(applyReview(s, 80, "2026-12-24").nextReviewDate).toBe("2027-01-07");
    expect(applyReview(s, 79, "2026-12-24")).toMatchObject({ intervalStep: 0, nextReviewDate: "2026-12-25", success: false });
  });
  it("TC-014-03 경계: 연말·윤년 날짜 계산", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2027-02-28", 1)).toBe("2027-03-01");
  });
  it("TC-014-04 정상(통합): 오늘 카드 3장 → due 3장, 성공/실패에 따라 다음 날짜, 내일 due 목록", async () => {
    const { repos } = await freshRepos();
    for (const en of ["One a.", "Two b.", "Three c."])
      await repos.reviews.create({ frontKo: "뜻", contextKo: "ctx", backEn: en, sourceType: "correction", sourceLessonId: "INT-TRV-01" }, "2026-12-23");
    const due = await repos.reviews.due("2026-12-24");
    expect(due).toHaveLength(3);
    const ok = await repos.reviews.applyResult(due[0].id, 90, "2026-12-24");
    const ng = await repos.reviews.applyResult(due[1].id, 40, "2026-12-24");
    expect(ok.nextReviewDate).toBe("2026-12-27");
    expect(ng.nextReviewDate).toBe("2026-12-25");
    expect((await repos.reviews.due("2026-12-24")).map((c) => c.backEn)).toEqual(["Three c."]);
  });
});

// ───────────── REQ-013: 카드 생성 ─────────────
describe("TC-013 복습 카드 (REQ-013)", () => {
  const lesson = () => loadContentFiles().lessons["INT-TRV-01"] as Lesson;
  it("TC-013-01 정상: 교정 2개 → 카드 2장, 다음 복습일 내일, 출처 레슨·생성일", async () => {
    const { repos } = await freshRepos();
    const cands = cardCandidates(lesson(), [
      { corrected: "I want to change rooms.", natural: "Would it be possible to switch rooms?", meaningKo: "방을 바꾸고 싶어요", explanationKo: "x" },
      { corrected: "The air conditioner isn't working.", natural: "The AC doesn't seem to be working.", meaningKo: "에어컨이 안 돼요", explanationKo: "y" },
    ], {});
    expect(cands).toHaveLength(2);
    for (const c of cands) expect(await repos.reviews.create(c, "2026-12-24")).toBe(true);
    const all = await repos.reviews.all();
    expect(all).toHaveLength(2);
    for (const c of all) expect(c).toMatchObject({ sourceLessonId: "INT-TRV-01", createdAt: "2026-12-24", nextReviewDate: "2026-12-25" });
  });
  it("TC-013-02 경계: 같은 문장(대소문자·문장부호만 다름)은 1장", async () => {
    const { repos } = await freshRepos();
    const base = { frontKo: "a", contextKo: "b", sourceType: "correction" as const, sourceLessonId: "INT-TRV-01" };
    expect(await repos.reviews.create({ ...base, backEn: "I want to change rooms." }, "2026-12-24")).toBe(true);
    expect(await repos.reviews.create({ ...base, backEn: "i want to change rooms" }, "2026-12-24")).toBe(false);
    expect(await repos.reviews.all()).toHaveLength(1);
  });
  it("TC-013-03 정상: 따라 하기 '다시 해 보기' 판정 문장은 카드 후보, 통과 문장은 아님", () => {
    const c = cardCandidates(lesson(), [], { 0: { verdict: "retry", score: 40, bestScore: 40, recognized: "x" }, 1: { verdict: "pass", score: 100, bestScore: 100, recognized: "y" } });
    expect(c.map((x) => x.backEn)).toEqual([lesson().shadowing[0].en]);
    expect(c[0].frontKo).toBe(lesson().shadowing[0].ko);
  });
  it("TC-013-04 오류: 카드 삭제 후 목록에서 사라진다", async () => {
    const { repos } = await freshRepos();
    await repos.reviews.create({ frontKo: "a", contextKo: "b", backEn: "Hello.", sourceType: "correction", sourceLessonId: "X" }, "2026-12-24");
    const [c] = await repos.reviews.all();
    await repos.reviews.remove(c.id);
    expect(await repos.reviews.all()).toHaveLength(0);
  });
});

// ───────────── REQ-001: 진단 (설계 §5.4 규칙을 독립 오라클로) ─────────────
describe("TC-001 레벨 진단 (REQ-001)", () => {
  const items = loadDiagnosis().items;
  const oracle = (b: number, n: number, a: number): Level => (b < 2 || n === 0 ? "BEG" : n < 2 || a === 0 ? "INT" : "ADV");
  it("TC-001-01 정상: 6문항 레벨당 2개, 64개 응답 조합 전부 설계 규칙과 일치 + 근거 문장 ≥1", () => {
    expect(items).toHaveLength(6);
    for (const lv of LEVELS) expect(items.filter((i) => i.level === lv)).toHaveLength(2);
    for (let mask = 0; mask < 64; mask++) {
      const ans = Object.fromEntries(items.map((it, k) => [it.id, !!(mask & (1 << k))]));
      const cnt = (lv: Level) => items.filter((i) => i.level === lv && ans[i.id]).length;
      const r = recommendLevel(items, ans);
      expect(r.level).toBe(oracle(cnt("BEG"), cnt("INT"), cnt("ADV")));
      expect(r.evidence.length).toBeGreaterThanOrEqual(1);
      expect(r.evidence.every((e) => e.level === r.level)).toBe(true);
    }
  });
  it("TC-001-02 경계: 모두 '어렵다' → BEG, 모두 '할 수 있다' → ADV", () => {
    expect(recommendLevel(items, {}).level).toBe("BEG");
    expect(recommendLevel(items, Object.fromEntries(items.map((i) => [i.id, true]))).level).toBe("ADV");
  });
  it("TC-001-03 문항은 한국어 번역 + 영어 원문을 모두 가진다", () => {
    for (const i of items) {
      expect(i.ko).toMatch(/[가-힣]/);
      expect(i.en).toMatch(/^I can/);
    }
  });
});

// ───────────── REQ-004: 루틴 ─────────────
describe("TC-004 오늘의 루틴 (REQ-004)", () => {
  const routine = loadRoutine();
  it("TC-004-01 정상: 6단계, 레벨별 합 15분, whyKo·methodName 존재", () => {
    for (const lv of LEVELS) {
      const plan = planRoutine(routine, lv, 3);
      expect(plan.map((p) => p.id)).toEqual(["review", "listen", "shadow", "roleplay", "feedback", "wrapup"]);
      expect(totalMinutes(plan)).toBe(15);
      for (const p of plan) expect(p.whyKo.length && p.methodName.length).toBeTruthy();
    }
  });
  it("TC-004-02 경계: 초급은 듣기+따라 하기 비중이 중급보다 크고, 고급 역할극 = 7분 (PRD 수용 기준)", () => {
    const m = (lv: Level) => Object.fromEntries(planRoutine(routine, lv, 1).map((p) => [p.id, p.minutes]));
    expect(m("BEG").listen + m("BEG").shadow).toBeGreaterThan(m("INT").listen + m("INT").shadow);
    expect(m("ADV").roleplay).toBe(7);
  });
  it("TC-004-03 경계: 복습 0개 → review 건너뜀, 첫 단계 listen, 순서대로 이어짐", () => {
    const plan = planRoutine(routine, "INT", 0);
    expect(firstStep(plan)).toBe("listen");
    const seq: string[] = [];
    let cur: any = firstStep(plan);
    while (cur) { seq.push(cur); cur = nextStep(plan, cur); }
    expect(seq).toEqual(["listen", "shadow", "roleplay", "feedback", "wrapup"]);
    expect(firstStep(planRoutine(routine, "INT", 2))).toBe("review");
  });
});

// ───────────── REQ-002 / REQ-016: 설정 유지 ─────────────
describe("TC-002/016 레벨·설정 (REQ-002, REQ-016)", () => {
  it("TC-002-01 정상: 레벨 변경 → TTS 기본 속도·한국어 설명이 새 레벨 값, DB 재오픈 후 유지", async () => {
    const db = await openAppDb("tester-reopen.db");
    const r1 = await openRepos(db);
    await r1.settings.setLevel("BEG");
    expect(await r1.settings.getAll()).toMatchObject({ level: "BEG", ttsRate: 0.75, koreanHelp: true });
    await r1.settings.setLevel("ADV");
    const r2 = await openRepos(await openAppDb("tester-reopen.db"));
    expect(r2.userId).toBe(r1.userId);
    expect(await r2.settings.getAll()).toMatchObject({ level: "ADV", ttsRate: 1.0, koreanHelp: false });
  });
  it("TC-016-01 정상: 음성·자막·입력 방식 설정이 재오픈 후 유지", async () => {
    const db = await openAppDb("tester-settings.db");
    const r1 = await openRepos(db);
    await r1.settings.set("ttsVoiceId", "v2");
    await r1.settings.set("subtitlesDefault", false);
    await r1.settings.set("inputMode", "text");
    const r2 = await openRepos(await openAppDb("tester-settings.db"));
    expect(await r2.settings.getAll()).toMatchObject({ ttsVoiceId: "v2", subtitlesDefault: false, inputMode: "text" });
  });
  it("TC-016-02 경계: 레벨 기본값 표 (BEG 0.75/한국어 켜짐, INT 1.0/켜짐, ADV 1.0/끔)", () => {
    expect([levelDefaults("BEG"), levelDefaults("INT"), levelDefaults("ADV")]).toEqual([
      { ttsRate: 0.75, koreanHelp: true }, { ttsRate: 1.0, koreanHelp: true }, { ttsRate: 1.0, koreanHelp: false },
    ]);
  });
});

// ───────────── REQ-015: 진도 ─────────────
describe("TC-015 학습 기록 (REQ-015)", () => {
  it("TC-015-01 정상: 레슨 완료 → 완료 수 1, 오늘 학습일, 연속일 갱신", async () => {
    const { repos } = await freshRepos();
    await repos.study.addSeconds("2026-12-23", 300);
    await repos.progress.markCompleted("INT-TRV-01");
    await repos.study.addSeconds("2026-12-24", 600);
    expect((await repos.progress.all())["INT-TRV-01"]).toMatchObject({ status: "completed", completedCount: 1 });
    expect(await repos.study.streak("2026-12-24")).toBe(2);
    expect(await repos.study.totalSeconds()).toBe(900);
  });
  it("TC-015-02 경계: 어제까지 학습, 오늘 아직 → 연속일 유지 / 이틀 비면 0", async () => {
    const { repos } = await freshRepos();
    await repos.study.addSeconds("2026-12-22", 60);
    await repos.study.addSeconds("2026-12-23", 60);
    expect(await repos.study.streak("2026-12-24")).toBe(2);
    expect(await repos.study.streak("2026-12-26")).toBe(0);
  });
  it("TC-015-03 정상: 따라 하기 재시도 시 마지막 결과는 새 값, 최고 점수 유지 (REQ-006)", async () => {
    const { repos } = await freshRepos();
    await repos.progress.recordShadow("INT-TRV-01", 0, 90, "pass");
    await repos.progress.recordShadow("INT-TRV-01", 0, 50, "retry");
    expect((await repos.progress.shadowAttempts("INT-TRV-01"))[0]).toMatchObject({ bestScore: 90, lastScore: 50, lastVerdict: "retry" });
  });
});

// ───────────── REQ-017 / NFR-05f: 모두 삭제 ─────────────
describe("TC-017 내 데이터 모두 삭제 (REQ-017)", () => {
  it("TC-017-01 정상: 학습·대화·카드·설정 전부 0행, 새 user_id, onboarded=false로 돌아감", async () => {
    const { db, repos } = await freshRepos();
    await repos.settings.set("onboarded", true);
    await repos.progress.markCompleted("INT-TRV-01");
    await repos.study.addSeconds("2026-12-24", 60);
    await repos.reviews.create({ frontKo: "a", contextKo: "b", backEn: "Hi.", sourceType: "correction", sourceLessonId: "X" }, "2026-12-24");
    const cid = await repos.conversations.start("INT-TRV-01", "INT");
    await repos.conversations.addUtterance(cid, { speaker: "ai", text: "Hello" } as any);
    const newId = await wipeAll(db);
    expect(newId).not.toBe(repos.userId);
    for (const t of ["correction", "feedback", "utterance", "conversation", ...USER_TABLES])
      expect((await db.getFirstAsync<{ n: number }>(`SELECT COUNT(*) n FROM ${t}`))!.n).toBe(0);
    const r2 = await openRepos(db);
    expect(r2.userId).toBe(newId);
    expect((await r2.settings.getAll()).onboarded).toBe(false);
  });
});

// ───────────── NFR-03: 지연 계산 ─────────────
describe("TC-N03 지연 통계 (NFR-03, TASK-046)", () => {
  it("TC-N03-01 중간값·p90 (홀수/짝수/빈 값)", () => {
    expect(median([5, 1, 3])).toBe(3);
    expect(median([1, 2, 3, 4])).toBe(2.5);
    expect(p90([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])).toBe(9);
    expect(median([])).toBeNull();
  });
});

// ───────────── NFR-06 / 계약: 레슨 → 프록시 scenario ─────────────
describe("TC-N06 콘텐츠 분리·전송 페이로드 (NFR-06, §6 계약)", () => {
  it("TC-N06-01 scenarioPayload는 화면 전용 필드(goalStepsKo)를 빼고 §6 필드만 보낸다", async () => {
    const allowed = ["aiRole", "userGoalKo", "setting", "openingLine", "successCriteria", "judgement", "maxTurns", "closingPrompt", "aiRules"];
    for (const l of await allLessons()) {
      const p = scenarioPayload(l) as Record<string, unknown>;
      for (const k of Object.keys(p)) expect(allowed).toContain(k);
    }
  });
  it("TC-N06-02 데이터만 바꾼 새 레슨(ADV-TRV-02 복제)이 검증을 통과한다 (코드 변경 없음)", async () => {
    const files = clone(loadContentFiles());
    const copy = clone(files.lessons["ADV-TRV-01"]) as any;
    copy.id = "ADV-TRV-02";
    (files.lessons as any)["ADV-TRV-02"] = copy;
    (files.index as any).lessons.push("ADV-TRV-02");
    expect(validateContent(files)).toEqual([]);
    await expect(new BundledContentSource({ ...(files.lessons as any) }, (files.index as any).lessons).getLesson("ADV-TRV-02")).resolves.toMatchObject({ id: "ADV-TRV-02" });
  });
});
