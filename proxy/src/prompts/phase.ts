// 턴 단계 계산 (iter-02 30-design §7.2, ADR-010). 앱은 turnIndex·maxTurns 만 보내고 단계는 프록시가 정한다.
export type TurnPhase = "open" | "closing" | "final";

/** [가정] 마무리 유도는 마지막 2턴 전부터 (12턴이면 10·11턴) */
export const CLOSING_LEAD_TURNS = 2;

export function turnPhase(turnIndex: number, maxTurns: number): TurnPhase {
  if (turnIndex >= maxTurns) return "final";
  if (turnIndex >= maxTurns - CLOSING_LEAD_TURNS) return "closing";
  return "open";
}
