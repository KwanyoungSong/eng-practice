import { openAppDb, Db } from "../../src/data/db";
import { openRepos } from "../../src/data/repos";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const mock = require("expo-sqlite");

let n = 0;
export async function freshDb(): Promise<Db> {
  return openAppDb(`test-${++n}.db`);
}
export async function freshRepos() {
  const db = await freshDb();
  return { db, repos: await openRepos(db) };
}
export const resetDbs = () => mock.__resetMockDatabases();
