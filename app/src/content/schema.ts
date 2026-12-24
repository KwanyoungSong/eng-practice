// 레슨·진단·루틴 콘텐츠 스키마 (30-design §5.3, §5.4). zod로 검증한다.
import { z } from "zod";

export const LEVELS = ["BEG", "INT", "ADV"] as const;
export const SITUATIONS = ["BIZ", "DAY", "TRV"] as const;
export const ROUTINE_STEP_IDS = ["review", "listen", "shadow", "roleplay", "feedback", "wrapup"] as const;

export type Level = (typeof LEVELS)[number];
export type Situation = (typeof SITUATIONS)[number];
export type RoutineStepId = (typeof ROUTINE_STEP_IDS)[number];

export const LESSON_ID_RE = /^(BEG|INT|ADV)-(BIZ|DAY|TRV)-\d{2}$/;
export const HANGUL_RE = /[가-힣]/;

const noHangul = (label: string) =>
  z.string().min(1).refine((s) => !HANGUL_RE.test(s), { message: `${label}: 영어 필드에 한글이 있으면 안 됩니다` });

export const LevelSchema = z.enum(LEVELS);
export const SituationSchema = z.enum(SITUATIONS);

export const SuccessCriterionSchema = z.strictObject({
  id: z.string().regex(/^C[1-6]$/),
  descriptionKo: z.string().min(1),
  checkForAi: z.string().min(1),
  examples: z.array(z.string().min(1)).optional(),
});

export const ScenarioSchema = z.strictObject({
  aiRole: z.strictObject({
    name: z.string().min(1),
    descriptionKo: z.string().min(1),
    descriptionEn: z.string().min(1).optional(),
  }),
  userGoalKo: z.string().min(1),
  goalStepsKo: z.array(z.string().min(1)).min(1),
  setting: z.string().min(1).optional(),
  openingLine: noHangul("openingLine"),
  successCriteria: z.array(SuccessCriterionSchema).min(2).max(6),
  judgement: z.strictObject({ successMin: z.number().int().min(1), almostMin: z.number().int().min(0) }),
  maxTurns: z.number().int().min(1).max(12),
  closingPrompt: noHangul("closingPrompt"),
  aiRules: z.array(z.string().min(1)),
});

export const LessonSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    id: z.string().regex(LESSON_ID_RE),
    level: LevelSchema,
    cefr: z.string().min(1),
    situation: SituationSchema,
    title: z.strictObject({ ko: z.string().min(1) }),
    sceneKo: z.string().min(1),
    personaNote: z.string().optional(),
    targetExpressions: z
      .array(z.strictObject({ en: noHangul("targetExpressions.en"), ko: z.string().optional() }))
      .length(5),
    modelDialogue: z
      .array(
        z.strictObject({
          speaker: noHangul("speaker"),
          role: z.enum(["ai", "user"]),
          en: noHangul("modelDialogue.en"),
          ko: z.string().min(1),
        }),
      )
      .min(4)
      .max(8),
    shadowing: z
      .array(
        z.strictObject({
          en: noHangul("shadowing.en"),
          ko: z.string().min(1),
          tipKo: z.string().min(1),
          aliases: z.record(z.string(), z.array(z.string().min(1))).optional(),
          splitAt: z.number().int().min(1).optional(),
        }),
      )
      .length(8),
    scenario: ScenarioSchema,
    routineOverride: z.partialRecord(z.enum(ROUTINE_STEP_IDS), z.number().int().min(0)).optional(),
  })
  .superRefine((l, ctx) => {
    const [lv, si] = l.id.split("-");
    if (lv !== l.level) ctx.addIssue({ code: "custom", message: `id 접두(${lv})와 level(${l.level})이 다릅니다`, path: ["id"] });
    if (si !== l.situation)
      ctx.addIssue({ code: "custom", message: `id 상황(${si})과 situation(${l.situation})이 다릅니다`, path: ["id"] });
    const ids = l.scenario.successCriteria.map((c) => c.id);
    if (new Set(ids).size !== ids.length)
      ctx.addIssue({ code: "custom", message: "successCriteria.id 중복", path: ["scenario", "successCriteria"] });
    const { successMin, almostMin } = l.scenario.judgement;
    if (successMin > l.scenario.successCriteria.length)
      ctx.addIssue({ code: "custom", message: "judgement.successMin > successCriteria 수", path: ["scenario", "judgement"] });
    if (!(almostMin < successMin))
      ctx.addIssue({ code: "custom", message: "judgement.almostMin < successMin 이어야 합니다", path: ["scenario", "judgement"] });
  });

export type Lesson = z.infer<typeof LessonSchema>;
export type Scenario = z.infer<typeof ScenarioSchema>;
export type SuccessCriterion = z.infer<typeof SuccessCriterionSchema>;
export type ShadowItem = Lesson["shadowing"][number];

export interface LessonSummary {
  id: string;
  level: Level;
  situation: Situation;
  title: string;
  sceneKo: string;
}

export const IndexSchema = z.strictObject({ schemaVersion: z.literal(1), lessons: z.array(z.string().regex(LESSON_ID_RE)).min(1) });

export const DiagnosisSchema = z.strictObject({
  schemaVersion: z.literal(1),
  items: z
    .array(z.strictObject({ id: z.string().regex(/^D[1-6]$/), level: LevelSchema, en: noHangul("diagnosis.en"), ko: z.string().min(1) }))
    .length(6)
    .superRefine((items, ctx) => {
      for (const lv of LEVELS) {
        if (items.filter((i) => i.level === lv).length !== 2)
          ctx.addIssue({ code: "custom", message: `진단 문항은 레벨(${lv})당 2개여야 합니다` });
      }
    }),
});
export type Diagnosis = z.infer<typeof DiagnosisSchema>;
export type DiagnosisItem = Diagnosis["items"][number];

const RoutineStepSchema = z.strictObject({
  id: z.enum(ROUTINE_STEP_IDS),
  nameKo: z.string().min(1),
  whyKo: z.string().min(1),
  methodName: z.string().min(1),
});
export const RoutineSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    steps: z.array(RoutineStepSchema).length(6),
    minutes: z.record(LevelSchema, z.record(z.enum(ROUTINE_STEP_IDS), z.number().int().min(0))),
  })
  .superRefine((r, ctx) => {
    const order = r.steps.map((s) => s.id).join(",");
    if (order !== ROUTINE_STEP_IDS.join(",")) ctx.addIssue({ code: "custom", message: `루틴 단계 순서가 다릅니다: ${order}` });
    for (const lv of LEVELS) {
      const sum = Object.values(r.minutes[lv] ?? {}).reduce((a, b) => a + b, 0);
      if (sum !== 15) ctx.addIssue({ code: "custom", message: `${lv} 루틴 합계가 15분이 아닙니다 (${sum})` });
    }
  });
export type Routine = z.infer<typeof RoutineSchema>;
