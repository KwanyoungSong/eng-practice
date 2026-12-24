// ContentSource: 콘텐츠 원격 배포 자리 (30-design §8, NFR-06). 이번 반복은 번들 JSON.
import { BUNDLED_LESSONS } from "./bundle.generated";
import { Diagnosis, DiagnosisSchema, Lesson, LessonSchema, LessonSummary, Level, Routine, RoutineSchema, Situation } from "./schema";
import indexJson from "../../content/index.json";
import diagnosisJson from "../../content/diagnosis.json";
import routineJson from "../../content/routine.json";

export interface ContentSource {
  listLessons(): Promise<LessonSummary[]>;
  getLesson(id: string): Promise<Lesson>;
}

export const toSummary = (l: Lesson): LessonSummary => ({ id: l.id, level: l.level, situation: l.situation, title: l.title.ko, sceneKo: l.sceneKo });

export class BundledContentSource implements ContentSource {
  private cache = new Map<string, Lesson>();
  constructor(
    private readonly raw: Record<string, unknown> = BUNDLED_LESSONS,
    private readonly ids: string[] = (indexJson as { lessons: string[] }).lessons,
  ) {}
  async listLessons(): Promise<LessonSummary[]> {
    return Promise.all(this.ids.map(async (id) => toSummary(await this.getLesson(id))));
  }
  async getLesson(id: string): Promise<Lesson> {
    const hit = this.cache.get(id);
    if (hit) return hit;
    const raw = this.raw[id];
    if (!raw) throw new Error(`레슨을 찾을 수 없습니다: ${id}`);
    const lesson = LessonSchema.parse(raw);
    this.cache.set(id, lesson);
    return lesson;
  }
}

export const lessonsFor = (all: LessonSummary[], level: Level, situation: Situation) =>
  all.filter((l) => l.level === level && l.situation === situation);

export const loadDiagnosis = (): Diagnosis => DiagnosisSchema.parse(diagnosisJson);
export const loadRoutine = (): Routine => RoutineSchema.parse(routineJson);
