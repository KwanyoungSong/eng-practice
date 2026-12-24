// TASK-005 sqlite 목 / TASK-016 DB·Settings / TASK-017 Progress·Study / TASK-018 Conversation·Review·wipe
import { ensureUser, migrate, openAppDb, wipeAll } from "../../src/data/db";
import { openRepos } from "../../src/data/repos";
import { dedupeKeyOf } from "../../src/data/repos/review";
import { freshRepos } from "../helpers/db";

describe("TASK-016 db + settings", () => {
  it("첫 실행 기본값", async () => {
    const { repos } = await freshRepos();
    expect(await repos.settings.getAll()).toEqual({
      level: null, ttsVoiceId: null, ttsRate: 1.0, subtitlesDefault: true, koreanHelp: true, inputMode: "voice", onboarded: false, privacyNoticeVersion: null,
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
    expect(await migrate(db)).toBe(1);
    expect(await migrate(db)).toBe(1);
    expect(await ensureUser(db)).toBe(id);
    const row = await db.getFirstAsync<{ user_version: number }>("PRAGMA user_version");
    expect(row!.user_version).toBe(1);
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
