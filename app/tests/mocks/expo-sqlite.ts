// expo-sqlite 목: Node 내장 node:sqlite(DatabaseSync, in-memory)로 앱이 쓰는 API 일부를 구현 (TASK-005 [가정]: better-sqlite3 대신 node:sqlite)
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { DatabaseSync } = require("node:sqlite");

type Params = unknown[] | Record<string, unknown> | undefined;
const norm = (p: Params) => (p === undefined ? [] : Array.isArray(p) ? p : [p]);
const files = new Map<string, any>();

class MockDb {
  constructor(public readonly raw: any) {}
  async execAsync(sql: string) { this.raw.exec(sql); }
  async runAsync(sql: string, params?: Params) {
    const r = this.raw.prepare(sql).run(...(norm(params) as any[]));
    return { lastInsertRowId: Number(r.lastInsertRowid), changes: Number(r.changes) };
  }
  async getAllAsync<T>(sql: string, params?: Params): Promise<T[]> {
    return this.raw.prepare(sql).all(...(norm(params) as any[])).map((r: any) => ({ ...r }));
  }
  async getFirstAsync<T>(sql: string, params?: Params): Promise<T | null> {
    const r = this.raw.prepare(sql).get(...(norm(params) as any[]));
    return r ? { ...r } : null;
  }
  async withTransactionAsync(task: () => Promise<void>) {
    this.raw.exec("BEGIN");
    try { await task(); this.raw.exec("COMMIT"); } catch (e) { this.raw.exec("ROLLBACK"); throw e; }
  }
  async closeAsync() {}
}

/** 같은 이름은 같은 DB (재오픈 테스트용). __resetMockDatabases()로 초기화 */
export async function openDatabaseAsync(name: string) {
  if (!files.has(name)) files.set(name, new DatabaseSync(":memory:"));
  return new MockDb(files.get(name));
}
export function __resetMockDatabases() { files.clear(); }
