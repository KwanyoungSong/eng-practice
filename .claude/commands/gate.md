---
description: 사람의 게이트 결정을 기록한다. 예) /gate brief 확정 · /gate A 승인 · /gate A 반려 <사유> · /gate B 진행 · /gate B 종료
argument-hint: "<brief|A|B> <확정|승인|반려|진행|종료> [코멘트]"
---

사용자의 게이트 결정을 문서에 기록한다. 결정 자체를 대신 내리지 않는다. 인자가 비었거나 모호하면 아무것도 쓰지 말고 형식을 안내한다.

인자: $ARGUMENTS

| 입력 | 기록 위치 | STATUS 다음 차례 |
|------|----------|-----------------|
| `brief 확정` | docs/project-brief.md 상단 상태 → "확정 (YYYY-MM-DD)" | researcher |
| `A 승인` | loop/iter-01/20-prd.md §11, frontmatter status: approved | orchestrator ("범위" 모드) |
| `A 반려 <사유>` | 20-prd.md §11 (사유 포함), status: rejected | planner |
| `B 진행 [코멘트]` | loop/iter-NN/70-iteration-summary.md §6 | orchestrator ("시작" 모드) |
| `B 종료 [코멘트]` | 70-iteration-summary.md §6 | 사람 (릴리스 / 다음 마일스톤 계획) |

공통: STATUS.md의 게이트 항목과 이력에 한 줄 추가(일시, 결정, 코멘트). 기록 후 "다음은 `/next`로 진행하세요"라고 안내한다.
