// v1 스키마 (30-design §5.2). [가정] Metro가 .sql 을 번들하지 않으므로 TS 문자열로 둔다.
export const MIGRATION_001 = `
CREATE TABLE IF NOT EXISTS app_user (id TEXT PRIMARY KEY, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS setting (user_id TEXT NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY (user_id, key));
CREATE TABLE IF NOT EXISTS lesson_progress (user_id TEXT NOT NULL, lesson_id TEXT NOT NULL, status TEXT NOT NULL,
  completed_count INTEGER NOT NULL DEFAULT 0, last_completed_at TEXT, PRIMARY KEY (user_id, lesson_id));
CREATE TABLE IF NOT EXISTS shadow_attempt (user_id TEXT NOT NULL, lesson_id TEXT NOT NULL, item_index INTEGER NOT NULL,
  best_score INTEGER NOT NULL, last_score INTEGER NOT NULL, last_verdict TEXT NOT NULL,
  updated_at TEXT NOT NULL, PRIMARY KEY (user_id, lesson_id, item_index));
CREATE TABLE IF NOT EXISTS study_day (user_id TEXT NOT NULL, day TEXT NOT NULL,
  seconds INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, day));
CREATE TABLE IF NOT EXISTS conversation (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, lesson_id TEXT NOT NULL, level TEXT NOT NULL,
  started_at TEXT NOT NULL, ended_at TEXT, end_reason TEXT,
  turn_count INTEGER NOT NULL DEFAULT 0, hints_used INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS utterance (id TEXT PRIMARY KEY, conversation_id TEXT NOT NULL REFERENCES conversation(id) ON DELETE CASCADE,
  seq INTEGER NOT NULL, speaker TEXT NOT NULL,
  text TEXT NOT NULL, input_mode TEXT,
  stt_raw TEXT, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS feedback (conversation_id TEXT PRIMARY KEY REFERENCES conversation(id) ON DELETE CASCADE,
  result TEXT NOT NULL,
  criteria_json TEXT NOT NULL, good_point_json TEXT NOT NULL, no_correction_alt_json TEXT, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS correction (id TEXT PRIMARY KEY, conversation_id TEXT NOT NULL REFERENCES conversation(id) ON DELETE CASCADE,
  ord INTEGER NOT NULL, original TEXT NOT NULL, corrected TEXT NOT NULL, natural TEXT NOT NULL, explanation_ko TEXT NOT NULL,
  retry_best_score INTEGER);
CREATE TABLE IF NOT EXISTS review_card (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, dedupe_key TEXT NOT NULL,
  front_ko TEXT NOT NULL, context_ko TEXT NOT NULL, back_en TEXT NOT NULL,
  source_type TEXT NOT NULL,
  source_lesson_id TEXT NOT NULL, created_at TEXT NOT NULL,
  interval_step INTEGER NOT NULL DEFAULT 0,
  next_review_date TEXT NOT NULL, last_result TEXT, UNIQUE (user_id, dedupe_key));
`;
