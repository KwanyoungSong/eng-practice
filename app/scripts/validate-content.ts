// npm run validate:content — app/content 전체를 검사하고 실패 시 exit 1
import * as fs from "node:fs";
import * as path from "node:path";
import { validateContent } from "../src/content/validate";

const dir = path.resolve(__dirname, "../content");
const read = (p: string) => JSON.parse(fs.readFileSync(path.join(dir, p), "utf8"));
const lessons: Record<string, unknown> = {};
for (const f of fs.readdirSync(path.join(dir, "lessons")).filter((f) => f.endsWith(".json")))
  lessons[f.replace(/\.json$/, "")] = read(path.join("lessons", f));

const errors = validateContent({ index: read("index.json"), lessons, diagnosis: read("diagnosis.json"), routine: read("routine.json") });
if (errors.length) {
  console.error(`콘텐츠 검증 실패 (${errors.length}건)`);
  for (const e of errors) console.error(" - " + e);
  process.exit(1);
}
console.log(`콘텐츠 검증 통과: 레슨 ${Object.keys(lessons).length}개, diagnosis.json, routine.json`);
