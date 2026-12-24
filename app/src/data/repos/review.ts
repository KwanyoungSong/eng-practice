// TASK-018 ReviewRepo (REQ-013, 014)
import type { Db } from "../db";
import { newId } from "../../lib/id";
import { applyReview, initialSrs } from "../../lib/srs";
import { basicTokens } from "../../lib/compare/normalize";

export interface ReviewCard {
  id: string; dedupeKey: string; frontKo: string; contextKo: string; backEn: string;
  sourceType: "correction" | "shadowing"; sourceLessonId: string; createdAt: string;
  intervalStep: number; nextReviewDate: string; lastResult: "success" | "fail" | null;
}
export type NewCard = Pick<ReviewCard, "frontKo" | "contextKo" | "backEn" | "sourceType" | "sourceLessonId">;

/** 중복 키 = 정규화된 영어 문장 (소문자·문장부호 제거) */
export const dedupeKeyOf = (en: string) => basicTokens(en).join(" ");

const toCard = (r: any): ReviewCard => ({
  id: r.id, dedupeKey: r.dedupe_key, frontKo: r.front_ko, contextKo: r.context_ko, backEn: r.back_en, sourceType: r.source_type,
  sourceLessonId: r.source_lesson_id, createdAt: r.created_at, intervalStep: r.interval_step, nextReviewDate: r.next_review_date, lastResult: r.last_result,
});

export class ReviewRepo {
  constructor(private db: Db, private userId: string) {}

  /** 생성되면 true, 같은 문장이 이미 있으면 false */
  async create(card: NewCard, today: string): Promise<boolean> {
    const srs = initialSrs(today);
    const r = await this.db.runAsync(
      `INSERT OR IGNORE INTO review_card (id, user_id, dedupe_key, front_ko, context_ko, back_en, source_type, source_lesson_id, created_at, interval_step, next_review_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [newId(), this.userId, dedupeKeyOf(card.backEn), card.frontKo, card.contextKo, card.backEn, card.sourceType, card.sourceLessonId, today, srs.intervalStep, srs.nextReviewDate],
    );
    return r.changes > 0;
  }

  async due(today: string): Promise<ReviewCard[]> {
    const rows = await this.db.getAllAsync<any>(
      "SELECT * FROM review_card WHERE user_id = ? AND next_review_date <= ? ORDER BY next_review_date, created_at, rowid",
      [this.userId, today],
    );
    return rows.map(toCard);
  }

  async all(): Promise<ReviewCard[]> {
    return (await this.db.getAllAsync<any>("SELECT * FROM review_card WHERE user_id = ? ORDER BY created_at DESC, rowid DESC", [this.userId])).map(toCard);
  }

  async remove(id: string) {
    await this.db.runAsync("DELETE FROM review_card WHERE id = ? AND user_id = ?", [id, this.userId]);
  }

  async applyResult(id: string, score: number, today: string): Promise<ReviewCard> {
    const row = await this.db.getFirstAsync<any>("SELECT * FROM review_card WHERE id = ?", [id]);
    if (!row) throw new Error("card not found");
    const next = applyReview({ intervalStep: row.interval_step, nextReviewDate: row.next_review_date }, score, today);
    await this.db.runAsync("UPDATE review_card SET interval_step = ?, next_review_date = ?, last_result = ? WHERE id = ?", [
      next.intervalStep, next.nextReviewDate, next.success ? "success" : "fail", id,
    ]);
    return toCard({ ...row, interval_step: next.intervalStep, next_review_date: next.nextReviewDate, last_result: next.success ? "success" : "fail" });
  }
}
