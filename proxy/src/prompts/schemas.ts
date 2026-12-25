// Gemini responseSchema (OpenAPI 부분집합)
export const TURN_SCHEMA = {
  type: "OBJECT",
  // recast 를 먼저 쓰게 해서 답에 넣을 표현을 정하고 시작한다 (iter-05 ADR-037). 앱에는 보내지 않는다
  properties: {
    recast: { type: "STRING", nullable: true },
    reply: { type: "STRING" },
    shouldEnd: { type: "BOOLEAN" },
    clarification: { type: "BOOLEAN" },
    sayThis: { type: "STRING", nullable: true },
  },
  required: ["recast", "reply", "shouldEnd", "clarification", "sayThis"],
  propertyOrdering: ["recast", "reply", "shouldEnd", "clarification", "sayThis"],
} as const;

export const HINT_SCHEMA = {
  type: "OBJECT",
  properties: {
    hints: { type: "ARRAY", items: { type: "OBJECT", properties: { en: { type: "STRING" }, ko: { type: "STRING" } }, required: ["en"] } },
  },
  required: ["hints"],
} as const;

export const FEEDBACK_SCHEMA = {
  type: "OBJECT",
  properties: {
    criteria: {
      type: "ARRAY",
      items: { type: "OBJECT", properties: { id: { type: "STRING" }, met: { type: "BOOLEAN" }, quote: { type: "STRING", nullable: true } }, required: ["id", "met", "quote"] },
    },
    goodPoint: { type: "OBJECT", properties: { quote: { type: "STRING" }, explanationKo: { type: "STRING" } }, required: ["quote", "explanationKo"] },
    corrections: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: { original: { type: "STRING" }, corrected: { type: "STRING" }, natural: { type: "STRING" }, meaningKo: { type: "STRING" }, explanationKo: { type: "STRING" } },
        required: ["original", "corrected", "natural", "meaningKo", "explanationKo"],
      },
    },
    noCorrectionAlternative: { type: "OBJECT", nullable: true, properties: { en: { type: "STRING" }, explanationKo: { type: "STRING" } }, required: ["en", "explanationKo"] },
  },
  required: ["criteria", "goodPoint", "corrections", "noCorrectionAlternative"],
} as const;
