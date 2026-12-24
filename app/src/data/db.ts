// TASK-016 DB 열기·마이그레이션(PRAGMA user_version)·app_user (ADR-003)
import * as SQLite from "expo-sqlite";
import { MIGRATION_001 } from "./migrations/001_init";
import { newId } from "../lib/id";

/** 앱이 쓰는 expo-sqlite API 부분집합 (테스트는 node:sqlite 목) */
export type Db = Pick<SQLite.SQLiteDatabase, "execAsync" | "runAsync" | "getAllAsync" | "getFirstAsync" | "withTransactionAsync">;

export const MIGRATIONS: string[] = [MIGRATION_001];
export const DB_NAME = "eng-practice.db";

export async function openAppDb(name = DB_NAME): Promise<Db> {
  const db = await SQLite.openDatabaseAsync(name);
  await db.execAsync("PRAGMA foreign_keys = ON;");
  await migrate(db);
  return db;
}

export async function migrate(db: Db): Promise<number> {
  const row = await db.getFirstAsync<{ user_version: number }>("PRAGMA user_version");
  let v = row?.user_version ?? 0;
  while (v < MIGRATIONS.length) {
    await db.execAsync(MIGRATIONS[v]);
    v++;
    await db.execAsync(`PRAGMA user_version = ${v}`);
  }
  return v;
}

/** 로컬 사용자 식별자 (NFR-09). 없으면 만든다 */
export async function ensureUser(db: Db): Promise<string> {
  const row = await db.getFirstAsync<{ id: string }>("SELECT id FROM app_user ORDER BY created_at LIMIT 1");
  if (row) return row.id;
  const id = newId();
  await db.runAsync("INSERT INTO app_user (id, created_at) VALUES (?, ?)", [id, new Date().toISOString()]);
  return id;
}

export const USER_TABLES = ["setting", "lesson_progress", "shadow_attempt", "study_day", "review_card"] as const;

/** "내 데이터 모두 삭제" (REQ-017): 모든 테이블 비우고 새 user_id 생성 */
export async function wipeAll(db: Db): Promise<string> {
  let id = "";
  await db.withTransactionAsync(async () => {
    for (const t of ["correction", "feedback", "utterance", "conversation", ...USER_TABLES, "app_user"])
      await db.runAsync(`DELETE FROM ${t}`, []);
    id = newId();
    await db.runAsync("INSERT INTO app_user (id, created_at) VALUES (?, ?)", [id, new Date().toISOString()]);
  });
  return id;
}
