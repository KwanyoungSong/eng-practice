// 요청 검증 (zod strict: 알 수 없는 필드 = 400, 오디오 필드 차단) — 30-design §6, §9
import { z } from "zod";

export const MAX_BODY_BYTES = 32 * 1024;
/** 발화 상한 (iter-03 ADR-017). 앱 services/tutorApi.ts 의 같은 이름 상수와 값이 같아야 한다 */
export const MAX_USER_TEXT = 1000;
/** 대화 최대 턴 (scenario.maxTurns·turnIndex 상한) */
export const MAX_TURNS = 12;
/** 시작 대사 1 + 턴마다 사용자·AI 2줄 (iter-02 ADR-010) */
export const MAX_HISTORY = 1 + MAX_TURNS * 2;
/** AI 응답 상한 — 넘으면 502. 다음 요청 이력(MAX_LINE)에서 400이 나는 것을 막는다 */
export const MAX_REPLY = 1000;
const MAX_LINE = 2000; // [가정] AI 발화 포함 이력 한 줄 상한

export const LevelSchema = z.enum(["BEG", "INT", "ADV"]);
export const ScenarioSchema = z.strictObject({
  aiRole: z.strictObject({ name: z.string().min(1).max(100), descriptionKo: z.string().min(1).max(3000), descriptionEn: z.string().max(3000).optional() }),
  userGoalKo: z.string().min(1).max(2000),
  setting: z.string().max(200).optional(),
  openingLine: z.string().min(1).max(MAX_LINE),
  successCriteria: z
    .array(z.strictObject({ id: z.string().regex(/^C[1-6]$/), descriptionKo: z.string().max(1000), checkForAi: z.string().min(1).max(1000), examples: z.array(z.string().max(200)).max(10).optional() }))
    .min(2)
    .max(6),
  judgement: z.strictObject({ successMin: z.number().int().min(1), almostMin: z.number().int().min(0) }),
  maxTurns: z.number().int().min(1).max(MAX_TURNS),
  closingPrompt: z.string().min(1).max(500),
  aiRules: z.array(z.string().max(1000)).max(20),
});
export const HistorySchema = z.array(z.strictObject({ speaker: z.enum(["ai", "user"]), text: z.string().min(1).max(MAX_LINE) })).max(MAX_HISTORY);
const TargetExpressionsSchema = z.array(z.strictObject({ en: z.string().min(1).max(300), ko: z.string().max(300).optional() })).max(10);
const LessonId = z.string().regex(/^(BEG|INT|ADV)-(BIZ|DAY|TRV)-\d{2}$/);

export const TurnRequestSchema = z.strictObject({
  lessonId: LessonId,
  level: LevelSchema,
  scenario: ScenarioSchema,
  history: HistorySchema.min(1),
  userText: z.string().trim().min(1).max(MAX_USER_TEXT),
  turnIndex: z.number().int().min(1).max(MAX_TURNS),
});
export const HintRequestSchema = z.strictObject({
  lessonId: LessonId,
  level: LevelSchema,
  koreanHelp: z.boolean(),
  scenario: ScenarioSchema,
  targetExpressions: TargetExpressionsSchema,
  history: HistorySchema,
});
export const FeedbackRequestSchema = z.strictObject({
  lessonId: LessonId,
  level: LevelSchema,
  scenario: ScenarioSchema,
  /** 앱은 항상 보낸다. 배포 시점이 다른 옛 앱을 위해 선택 필드 */
  targetExpressions: TargetExpressionsSchema.optional(),
  /** 사용자 발화가 없으면 피드백할 것이 없다 (iter-03 ADR-019) */
  history: HistorySchema.min(1).refine((h) => h.some((x) => x.speaker === "user"), "history needs a user utterance"),
  hintsUsed: z.number().int().min(0).max(100),
});

export type Scenario = z.infer<typeof ScenarioSchema>;
export type History = z.infer<typeof HistorySchema>;
export type Level = z.infer<typeof LevelSchema>;
export type TurnRequest = z.infer<typeof TurnRequestSchema>;
export type HintRequest = z.infer<typeof HintRequestSchema>;
export type FeedbackRequest = z.infer<typeof FeedbackRequestSchema>;
