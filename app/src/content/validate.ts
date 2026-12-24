// 콘텐츠 검증 규칙 (30-design §5.3 "검증 규칙"). validate-content 스크립트와 단위 테스트가 함께 쓴다.
import { DiagnosisSchema, IndexSchema, LessonSchema, LEVELS, RoutineSchema, SITUATIONS } from "./schema";

export interface ContentFiles {
  index: unknown;
  /** 파일명(확장자 제외) → JSON */
  lessons: Record<string, unknown>;
  diagnosis: unknown;
  routine: unknown;
}

function zodMsgs(prefix: string, err: { issues: { path: PropertyKey[]; message: string }[] }): string[] {
  return err.issues.map((i) => `${prefix}: ${i.path.map(String).join(".") || "(root)"} ${i.message}`);
}

export function validateContent(files: ContentFiles): string[] {
  const errors: string[] = [];
  const idx = IndexSchema.safeParse(files.index);
  if (!idx.success) errors.push(...zodMsgs("index.json", idx.error));
  const valid: { id: string; level: string; situation: string }[] = [];
  for (const [file, json] of Object.entries(files.lessons)) {
    const r = LessonSchema.safeParse(json);
    if (!r.success) {
      errors.push(...zodMsgs(`lessons/${file}.json`, r.error));
      continue;
    }
    if (r.data.id !== file) errors.push(`lessons/${file}.json: id(${r.data.id})가 파일명과 다릅니다`);
    valid.push(r.data);
  }
  if (idx.success) {
    for (const id of idx.data.lessons) if (!(id in files.lessons)) errors.push(`index.json: ${id} 레슨 파일이 없습니다`);
    if (new Set(idx.data.lessons).size !== idx.data.lessons.length) errors.push("index.json: 중복 ID");
    const listed = valid.filter((l) => idx.data.lessons.includes(l.id));
    for (const lv of LEVELS)
      for (const si of SITUATIONS)
        if (!listed.some((l) => l.level === lv && l.situation === si)) errors.push(`9칸 규칙: ${lv}×${si} 칸에 레슨이 없습니다`);
  }
  const d = DiagnosisSchema.safeParse(files.diagnosis);
  if (!d.success) errors.push(...zodMsgs("diagnosis.json", d.error));
  const rt = RoutineSchema.safeParse(files.routine);
  if (!rt.success) errors.push(...zodMsgs("routine.json", rt.error));
  return errors;
}
