// TASK-005 sqlite 목 / TASK-016 DB·Settings / TASK-017 Progress·Study / TASK-018 Conversation·Review·wipe
import { ensureUser, migrate, MIGRATIONS, openAppDb, wipeAll } from "../../src/data/db";
import { openRepos } from "../../src/data/repos";
import { dedupeKeyOf } from "../../src/data/repos/review";
import { freshRepos } from "../helpers/db";
import { openDatabaseAsync } from "expo-sqlite";
import { MIGRATION_001 } from "../../src/data/migrations/001_init";

describe("TASK-016 db + settings", () => {
  it("첫 실행 기본값", async () => {
    const { repos } = await freshRepos();
    expect(await repos.settings.getAll()).toEqual({
      level: null, ttsVoiceId: null, ttsRate: 1.0, subtitlesDefault: true, koreanHelp: true, inputMode: "voice", onboarded: false, privacyNoticeVersion: null, turnGapMs: 1000, tutorialPending: false,
    });
  });
  it("레벨 변경 후 재오픈해도 유지, 레벨 기본값 반영", async () => {
    const db1 = await openAppDb("persist.db");
    const r1 = await openRepos(db1);
    await r1.settings.setLevel("BEG");
    await r1.settings.set("subtitlesDefault", false);
    const r2 = await openRepos(await openAppDb("persist.db"));
    expect(r2.userId).toBe(r1.userId);
    const s = await r2.settings.getAll();
    expect(s).toMatchObject({ level: "BEG", ttsRate: 0.75, koreanHelp: true, subtitlesDefault: false });
    await r2.settings.setLevel("ADV");
    expect(await r2.settings.getAll()).toMatchObject({ level: "ADV", ttsRate: 1.0, koreanHelp: false });
  });
  it("마이그레이션 2회 실행 무해", async () => {
    const db = await openAppDb("mig.db");
    const id = await ensureUser(db);
    expect(await migrate(db)).toBe(2);
    expect(await migrate(db)).toBe(2);
    expect(await ensureUser(db)).toBe(id);
    const row = await db.getFirstAsync<{ user_version: number }>("PRAGMA user_version");
    expect(row!.user_version).toBe(2);
  });
});

describe("TASK-017 progress + study", () => {
  it("최고 점수 갱신 규칙", async () => {
    const { repos } = await freshRepos();
    await repos.progress.recordShadow("INT-TRV-01", 0, 70, "almost");
    await repos.progress.recordShadow("INT-TRV-01", 0, 50, "retry");
    let a = (await repos.progress.shadowAttempts("INT-TRV-01"))[0];
    expect(a).toMatchObject({ bestScore: 70, lastScore: 50, lastVerdict: "retry" });
    await repos.progress.recordShadow("INT-TRV-01", 0, 95, "pass");
    a = (await repos.progress.shadowAttempts("INT-TRV-01"))[0];
    expect(a).toMatchObject({ bestScore: 95, lastScore: 95 });
  });
  it("레슨 완료 카운트, 완료 후 in_progress로 돌아가지 않음", async () => {
    const { repos } = await freshRepos();
    await repos.progress.markInProgress("BEG-DAY-01");
    expect((await repos.progress.all())["BEG-DAY-01"].status).toBe("in_progress");
    await repos.progress.markCompleted("BEG-DAY-01");
    await repos.progress.markInProgress("BEG-DAY-01");
    await repos.progress.markCompleted("BEG-DAY-01");
    expect((await repos.progress.all())["BEG-DAY-01"]).toMatchObject({ status: "completed", completedCount: 2 });
  });
  it.each([
    [["2026-12-24", "2026-12-23", "2026-12-22"], 3],
    [["2026-12-23", "2026-12-22"], 2], // 어제부터
    [["2026-12-24", "2026-12-22"], 1], // 끊김
    [["2026-12-21"], 0],
    [[], 0],
  ])("연속일 %j → %i", async (days, expected) => {
    const { repos } = await freshRepos();
    for (const d of days) await repos.study.addSeconds(d, 60);
    expect(await repos.study.streak("2026-12-24")).toBe(expected);
  });
  it("학습 시간 누적", async () => {
    const { repos } = await freshRepos();
    await repos.study.addSeconds("2026-12-24", 100);
    await repos.study.addSeconds("2026-12-24", 50);
    await repos.study.addSeconds("2026-12-23", 30);
    expect(await repos.study.totalSeconds()).toBe(180);
  });
});

describe("TASK-018 conversation + review + wipe", () => {
  const card = { frontKo: "방을 바꿀 수 있을까요?", contextKo: "호텔 방 문제 해결", backEn: "Would it be possible to switch rooms?", sourceType: "correction" as const, sourceLessonId: "INT-TRV-01" };
  it("같은 문장 2회 생성 시 1장 (문장부호·대소문자 달라도)", async () => {
    const { repos } = await freshRepos();
    expect(await repos.reviews.create(card, "2026-12-24")).toBe(true);
    expect(await repos.reviews.create({ ...card, backEn: "would it be possible to switch rooms" }, "2026-12-24")).toBe(false);
    expect(await repos.reviews.all()).toHaveLength(1);
    expect(dedupeKeyOf("Hi, there!")).toBe("hi there");
  });
  it("오늘 카드 질의 + SRS 적용 + 삭제", async () => {
    const { repos } = await freshRepos();
    await repos.reviews.create(card, "2026-12-24");
    await repos.reviews.create({ ...card, backEn: "It doesn't fit." }, "2026-12-24");
    expect(await repos.reviews.due("2026-12-24")).toHaveLength(0);
    const due = await repos.reviews.due("2026-12-25");
    expect(due).toHaveLength(2);
    expect(due[0].nextReviewDate).toBe("2026-12-25");
    const ok = await repos.reviews.applyResult(due[0].id, 90, "2026-12-25");
    expect(ok).toMatchObject({ intervalStep: 1, nextReviewDate: "2026-12-28", lastResult: "success" });
    const ng = await repos.reviews.applyResult(due[1].id, 40, "2026-12-25");
    expect(ng).toMatchObject({ intervalStep: 0, nextReviewDate: "2026-12-26", lastResult: "fail" });
    await repos.reviews.remove(due[1].id);
    expect(await repos.reviews.all()).toHaveLength(1);
  });
  it("대화·발화·피드백 저장과 조회", async () => {
    const { repos } = await freshRepos();
    const cid = await repos.conversations.start("INT-TRV-01", "INT");
    await repos.conversations.addUtterance(cid, { speaker: "ai", text: "Hello" });
    await repos.conversations.addUtterance(cid, { speaker: "user", text: "Hi", inputMode: "edited", sttRaw: "high" });
    await repos.conversations.end(cid, "user_end", 1, 2);
    await repos.conversations.saveFeedback(cid, {
      result: "almost", criteria: [{ id: "C1", met: true, quote: "Hi" }], goodPoint: { quote: "Hi", explanationKo: "좋아요" },
      corrections: [{ original: "Hi", corrected: "Hi.", natural: "Hello there.", explanationKo: "설명" }], noCorrectionAlternative: null,
    });
    const got = (await repos.conversations.get(cid))!;
    expect(got.utterances.map((u) => [u.seq, u.speaker, u.inputMode])).toEqual([[0, "ai", null], [1, "user", "edited"]]);
    expect(got.conversation).toMatchObject({ endReason: "user_end", turnCount: 1, hintsUsed: 2 });
    expect(got.feedback!.corrections[0].natural).toBe("Hello there.");
    await repos.conversations.setCorrectionRetryScore(got.corrections[0].id, 85);
    expect((await repos.conversations.get(cid))!.corrections[0].retryBestScore).toBe(85);
    expect(await repos.conversations.recent()).toHaveLength(1);
  });
  it("wipe 후 모든 테이블 0행·새 user_id", async () => {
    const { db, repos } = await freshRepos();
    await repos.settings.setLevel("INT");
    await repos.progress.markCompleted("INT-TRV-01");
    await repos.progress.recordShadow("INT-TRV-01", 1, 50, "retry");
    await repos.study.addSeconds("2026-12-24", 10);
    await repos.reviews.create(card, "2026-12-24");
    const cid = await repos.conversations.start("INT-TRV-01", "INT");
    await repos.conversations.addUtterance(cid, { speaker: "ai", text: "x" });
    const newId = await wipeAll(db);
    expect(newId).not.toBe(repos.userId);
    for (const t of ["setting", "lesson_progress", "shadow_attempt", "study_day", "conversation", "utterance", "feedback", "correction", "review_card"]) {
      const r = await db.getFirstAsync<{ n: number }>(`SELECT COUNT(*) n FROM ${t}`);
      expect([t, r!.n]).toEqual([t, 0]);
    }
    const users = await db.getAllAsync<{ id: string }>("SELECT id FROM app_user");
    expect(users).toEqual([{ id: newId }]);
  });
});

describe("TASK-064 설정 저장 규칙 (ADR-015)", () => {
  const rows = async (db: any) => (await db.getAllAsync("SELECT key, value FROM setting ORDER BY key")) as { key: string; value: string }[];
  it("직접 고른 속도는 레벨을 바꿔도 유지, 재오픈 후에도 유지", async () => {
    const r1 = await openRepos(await openAppDb("adr015.db"));
    await r1.settings.setLevel("INT");
    await r1.settings.set("ttsRate", 0.75);
    await r1.settings.setLevel("ADV");
    expect(await r1.settings.getAll()).toMatchObject({ level: "ADV", ttsRate: 0.75, koreanHelp: false });
    const r2 = await openRepos(await openAppDb("adr015.db"));
    expect(await r2.settings.getAll()).toMatchObject({ level: "ADV", ttsRate: 0.75, koreanHelp: false });
  });
  it("고르지 않았으면 새 레벨 기본값, DB에는 level 행만", async () => {
    const { db, repos } = await freshRepos();
    await repos.settings.setLevel("BEG");
    expect((await repos.settings.getAll()).ttsRate).toBe(0.75);
    await repos.settings.setLevel("INT");
    expect((await repos.settings.getAll()).ttsRate).toBe(1.0);
    expect(await rows(db)).toEqual([{ key: "level", value: "INT" }]);
  });
  it("현재 레벨 기본값과 같은 값을 고르면 행 삭제 → 다시 레벨을 따라감", async () => {
    const { db, repos } = await freshRepos();
    await repos.settings.setLevel("INT");
    await repos.settings.set("koreanHelp", false);
    expect(await rows(db)).toHaveLength(2);
    await repos.settings.set("koreanHelp", true);
    expect(await rows(db)).toHaveLength(1);
    await repos.settings.setLevel("ADV");
    expect((await repos.settings.getAll()).koreanHelp).toBe(false);
  });
});

describe("TASK-065 마이그레이션 002", () => {
  const version = async (db: any) => (await db.getFirstAsync("PRAGMA user_version")).user_version;
  it("데이터가 든 v1 DB → v2: 데이터 유지, 뜻은 비어 있음, 2회 실행 무해", async () => {
    const raw = await openDatabaseAsync("v1.db");
    await raw.execAsync(MIGRATION_001);
    await raw.execAsync("PRAGMA user_version = 1");
    await raw.runAsync("INSERT INTO app_user VALUES ('u1', '2026-12-24')", []);
    await raw.runAsync("INSERT INTO conversation (id, user_id, lesson_id, level, started_at) VALUES ('c1', 'u1', 'INT-TRV-01', 'INT', '2026-12-24')", []);
    await raw.runAsync("INSERT INTO correction (id, conversation_id, ord, original, corrected, natural, explanation_ko) VALUES ('k1', 'c1', 0, 'a', 'b', 'c', 'd')", []);
    const db = await openAppDb("v1.db");
    expect(await version(db)).toBe(2);
    expect(await migrate(db)).toBe(2);
    const got = await (await openRepos(db)).conversations.get("c1");
    expect(got!.corrections[0]).toMatchObject({ original: "a", explanationKo: "d" });
    expect(got!.corrections[0]).not.toHaveProperty("meaningKo");
  });
  it("SQL이 실패하면 버전과 스키마가 그대로", async () => {
    const db = await openAppDb("bad-mig.db");
    MIGRATIONS.push("ALTER TABLE correction ADD COLUMN x TEXT; ALTER TABLE no_such_table ADD COLUMN y TEXT;");
    try {
      await expect(migrate(db)).rejects.toThrow();
    } finally {
      MIGRATIONS.pop();
    }
    expect(await version(db)).toBe(2);
    const cols = await db.getAllAsync<{ name: string }>("PRAGMA table_info(correction)");
    expect(cols.map((c) => c.name)).toContain("meaning_ko");
    expect(cols.map((c) => c.name)).not.toContain("x");
  });
  it("meaningKo 저장·조회, 빈 문자열은 NULL", async () => {
    const { repos } = await freshRepos();
    const cid = await repos.conversations.start("INT-TRV-01", "INT");
    const c = { original: "a", corrected: "b", natural: "c", explanationKo: "d" };
    await repos.conversations.saveFeedback(cid, { result: "retry", criteria: [], goodPoint: { quote: "", explanationKo: "" }, corrections: [{ ...c, meaningKo: "뜻" }, { ...c, meaningKo: "" }, c], noCorrectionAlternative: null });
    expect((await repos.conversations.get(cid))!.corrections.map((x) => x.meaningKo)).toEqual(["뜻", undefined, undefined]);
  });
});
