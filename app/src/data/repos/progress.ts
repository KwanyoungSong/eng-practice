// TASK-017 ProgressRepo·StudyRepo (REQ-003, 006, 015)
import type { Db } from "../db";
import type { Verdict } from "../../lib/compare/align";
import { addDays } from "../../lib/date";

export type LessonStatus = "not_started" | "in_progress" | "completed";
export interface LessonProgress { lessonId: string; status: LessonStatus; completedCount: number; lastCompletedAt: string | null }
export interface ShadowAttempt { itemIndex: number; bestScore: number; lastScore: number; lastVerdict: Verdict }

export class ProgressRepo {
  constructor(private db: Db, private userId: string) {}

  async all(): Promise<Record<string, LessonProgress>> {
    const rows = await this.db.getAllAsync<any>("SELECT * FROM lesson_progress WHERE user_id = ?", [this.userId]);
    return Object.fromEntries(
      rows.map((r) => [r.lesson_id, { lessonId: r.lesson_id, status: r.status, completedCount: r.completed_count, lastCompletedAt: r.last_completed_at }]),
    );
  }

  async markInProgress(lessonId: string) {
    await this.db.runAsync(
      `INSERT INTO lesson_progress (user_id, lesson_id, status) VALUES (?, ?, 'in_progress')
       ON CONFLICT(user_id, lesson_id) DO UPDATE SET status = CASE WHEN status = 'completed' THEN status ELSE 'in_progress' END`,
      [this.userId, lessonId],
    );
  }

  /** 레슨 완료 = 사용자 발화가 1개 이상인 대화의 피드백을 받음 (iter-03 ADR-019) */
  async markCompleted(lessonId: string, at = new Date().toISOString()) {
    await this.db.runAsync(
      `INSERT INTO lesson_progress (user_id, lesson_id, status, completed_count, last_completed_at) VALUES (?, ?, 'completed', 1, ?)
       ON CONFLICT(user_id, lesson_id) DO UPDATE SET status = 'completed', completed_count = completed_count + 1, last_completed_at = excluded.last_completed_at`,
      [this.userId, lessonId, at],
    );
  }

  /** 재시도 시 마지막 결과는 새 결과로, 최고 점수는 유지 (REQ-006) */
  async recordShadow(lessonId: string, itemIndex: number, score: number, verdict: Verdict) {
    await this.db.runAsync(
      `INSERT INTO shadow_attempt (user_id, lesson_id, item_index, best_score, last_score, last_verdict, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id, lesson_id, item_index) DO UPDATE SET best_score = MAX(best_score, excluded.best_score),
         last_score = excluded.last_score, last_verdict = excluded.last_verdict, updated_at = excluded.updated_at`,
      [this.userId, lessonId, itemIndex, score, score, verdict, new Date().toISOString()],
    );
  }

  async shadowAttempts(lessonId: string): Promise<Record<number, ShadowAttempt>> {
    const rows = await this.db.getAllAsync<any>("SELECT * FROM shadow_attempt WHERE user_id = ? AND lesson_id = ?", [this.userId, lessonId]);
    return Object.fromEntries(
      rows.map((r) => [r.item_index, { itemIndex: r.item_index, bestScore: r.best_score, lastScore: r.last_score, lastVerdict: r.last_verdict }]),
    );
  }
}

export class StudyRepo {
  constructor(private db: Db, private userId: string) {}

  async addSeconds(day: string, seconds: number) {
    if (seconds <= 0) return;
    await this.db.runAsync(
      `INSERT INTO study_day (user_id, day, seconds) VALUES (?, ?, ?) ON CONFLICT(user_id, day) DO UPDATE SET seconds = seconds + excluded.seconds`,
      [this.userId, day, Math.round(seconds)],
    );
  }

  async days(): Promise<{ day: string; seconds: number }[]> {
    return this.db.getAllAsync("SELECT day, seconds FROM study_day WHERE user_id = ? ORDER BY day DESC", [this.userId]);
  }

  async totalSeconds(): Promise<number> {
    const r = await this.db.getFirstAsync<{ s: number | null }>("SELECT SUM(seconds) s FROM study_day WHERE user_id = ?", [this.userId]);
    return r?.s ?? 0;
  }

  /** 연속 학습일 = 오늘(또는 어제)부터 거꾸로 연속된 study_day 수 */
  async streak(today: string): Promise<number> {
    const set = new Set((await this.days()).map((d) => d.day));
    let start = set.has(today) ? today : addDays(today, -1);
    let n = 0;
    while (set.has(start)) {
      n++;
      start = addDays(start, -1);
    }
    return n;
  }
}
