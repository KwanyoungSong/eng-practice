import * as fs from "node:fs";
import * as path from "node:path";
import type { ContentFiles } from "../../src/content/validate";

export const CONTENT_DIR = path.resolve(__dirname, "../../content");
export const readJson = (p: string) => JSON.parse(fs.readFileSync(path.join(CONTENT_DIR, p), "utf8"));
export function loadContentFiles(): ContentFiles {
  const lessons: Record<string, unknown> = {};
  for (const f of fs.readdirSync(path.join(CONTENT_DIR, "lessons"))) lessons[f.replace(/\.json$/, "")] = readJson(`lessons/${f}`);
  return { index: readJson("index.json"), lessons, diagnosis: readJson("diagnosis.json"), routine: readJson("routine.json") };
}
export const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
