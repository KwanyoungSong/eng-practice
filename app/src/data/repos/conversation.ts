// TASK-018 ConversationRepo (REQ-008, 012, 015)
import type { Db } from "../db";
import { newId } from "../../lib/id";

export type EndReason = "user_end" | "max_turns" | "ai_end" | "error";
export type InputMode = "voice" | "text" | "edited";
export interface Utterance { id: string; seq: number; speaker: "ai" | "user"; text: string; inputMode: InputMode | null; sttRaw: string | null }
export interface CriterionResult { id: string; met: boolean; quote: string | null }
export interface Correction { original: string; corrected: string; natural: string; meaningKo?: string; explanationKo: string }
export interface FeedbackData {
  result: "success" | "almost" | "retry";
  criteria: CriterionResult[];
  goodPoint: { quote: string; explanationKo: string };
  corrections: Correction[];
  noCorrectionAlternative: { en: string; explanationKo: string } | null;
}
export interface StoredCorrection extends Correction { id: string; ord: number; retryBestScore: number | null }
export interface ConversationRow {
  id: string; lessonId: string; level: string; startedAt: string; endedAt: string | null; endReason: EndReason | null; turnCount: number; hintsUsed: number;
}

const toConv = (r: any): ConversationRow => ({
  id: r.id, lessonId: r.lesson_id, level: r.level, startedAt: r.started_at, endedAt: r.ended_at, endReason: r.end_reason, turnCount: r.turn_count, hintsUsed: r.hints_used,
});

export class ConversationRepo {
  constructor(private db: Db, private userId: string) {}

  async start(lessonId: string, level: string): Promise<string> {
    const id = newId();
    await this.db.runAsync("INSERT INTO conversation (id, user_id, lesson_id, level, started_at) VALUES (?, ?, ?, ?, ?)", [
      id, this.userId, lessonId, level, new Date().toISOString(),
    ]);
    return id;
  }

  async addUtterance(conversationId: string, u: { speaker: "ai" | "user"; text: string; inputMode?: InputMode; sttRaw?: string | null }) {
    const r = await this.db.getFirstAsync<{ n: number }>("SELECT COUNT(*) n FROM utterance WHERE conversation_id = ?", [conversationId]);
    await this.db.runAsync(
      "INSERT INTO utterance (id, conversation_id, seq, speaker, text, input_mode, stt_raw, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      [newId(), conversationId, r?.n ?? 0, u.speaker, u.text, u.speaker === "user" ? u.inputMode ?? "voice" : null, u.sttRaw ?? null, new Date().toISOString()],
    );
  }

  async end(conversationId: string, reason: EndReason, turnCount: number, hintsUsed: number) {
    await this.db.runAsync("UPDATE conversation SET ended_at = ?, end_reason = ?, turn_count = ?, hints_used = ? WHERE id = ?", [
      new Date().toISOString(), reason, turnCount, hintsUsed, conversationId,
    ]);
  }

  async saveFeedback(conversationId: string, f: FeedbackData) {
    await this.db.withTransactionAsync(async () => {
      await this.db.runAsync("DELETE FROM correction WHERE conversation_id = ?", [conversationId]);
      await this.db.runAsync(
        "INSERT OR REPLACE INTO feedback (conversation_id, result, criteria_json, good_point_json, no_correction_alt_json, created_at) VALUES (?, ?, ?, ?, ?, ?)",
        [conversationId, f.result, JSON.stringify(f.criteria), JSON.stringify(f.goodPoint),
          f.noCorrectionAlternative ? JSON.stringify(f.noCorrectionAlternative) : null, new Date().toISOString()],
      );
      let ord = 0;
      for (const c of f.corrections)
        await this.db.runAsync(
          "INSERT INTO correction (id, conversation_id, ord, original, corrected, natural, explanation_ko) VALUES (?, ?, ?, ?, ?, ?, ?)",
          // meaningKo는 v1 스키마에 컬럼이 없어 explanation 과 함께 JSON으로 보관하지 않고, 카드 생성 시 피드백 응답에서 바로 쓴다
          [newId(), conversationId, ord++, c.original, c.corrected, c.natural, c.explanationKo],
        );
    });
  }

  async setCorrectionRetryScore(correctionId: string, score: number) {
    await this.db.runAsync("UPDATE correction SET retry_best_score = MAX(COALESCE(retry_best_score, 0), ?) WHERE id = ?", [score, correctionId]);
  }

  async get(conversationId: string) {
    const c = await this.db.getFirstAsync<any>("SELECT * FROM conversation WHERE id = ?", [conversationId]);
    if (!c) return null;
    const utterances = (await this.db.getAllAsync<any>("SELECT * FROM utterance WHERE conversation_id = ? ORDER BY seq", [conversationId])).map(
      (u): Utterance => ({ id: u.id, seq: u.seq, speaker: u.speaker, text: u.text, inputMode: u.input_mode, sttRaw: u.stt_raw }),
    );
    const fb = await this.db.getFirstAsync<any>("SELECT * FROM feedback WHERE conversation_id = ?", [conversationId]);
    const corrections = (await this.db.getAllAsync<any>("SELECT * FROM correction WHERE conversation_id = ? ORDER BY ord", [conversationId])).map(
      (r): StoredCorrection => ({ id: r.id, ord: r.ord, original: r.original, corrected: r.corrected, natural: r.natural, explanationKo: r.explanation_ko, retryBestScore: r.retry_best_score }),
    );
    const feedback: FeedbackData | null = fb
      ? {
          result: fb.result,
          criteria: JSON.parse(fb.criteria_json),
          goodPoint: JSON.parse(fb.good_point_json),
          corrections,
          noCorrectionAlternative: fb.no_correction_alt_json ? JSON.parse(fb.no_correction_alt_json) : null,
        }
      : null;
    return { conversation: toConv(c), utterances, feedback, corrections };
  }

  async recent(limit = 10): Promise<ConversationRow[]> {
    const rows = await this.db.getAllAsync<any>(
      "SELECT * FROM conversation WHERE user_id = ? AND ended_at IS NOT NULL ORDER BY started_at DESC LIMIT ?",
      [this.userId, limit],
    );
    return rows.map(toConv);
  }
}
