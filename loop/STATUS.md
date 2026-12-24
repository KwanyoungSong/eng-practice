# 루프 상태판 (STATUS)

> 모든 에이전트는 작업 전 이 파일을 먼저 읽고, 작업 후 "다음 차례"와 "이력"을 갱신한다.

## 현재
| 항목 | 값 |
|------|----|
| 반복 (iteration) | 01 |
| 현재 단계 | 0. Brief 확정 완료 → 1. 리서치 대기 |
| **다음 차례** | **researcher** (`/next`) |
| 게이트 A (PRD 승인) | 대기 |
| 게이트 B (반복 종료) | 대기 |

## 이번 반복 범위 (scope)
- 1~2단계: 리서치, PRD 작성
- 3단계 이후: PRD의 MVP REQ (게이트 A 후 orchestrator가 "범위" 모드로 확정)

## 단계 진행
| 단계 | 담당 | 산출물 | 상태 |
|------|------|-------|------|
| 1 리서치 | researcher | iter-01/10-research.md | 대기 |
| 2 기획 | planner | iter-01/20-prd.md | 대기 |
| 3 설계 | architect | iter-01/30-design.md | 대기 |
| 4 개발 | developer | iter-01/40-dev-report.md | 대기 |
| 5 테스트 | tester | iter-01/50-test-report.md | 대기 |
| 6 리뷰 | reviewer | iter-01/60-review.md | 대기 |
| 7 판정 | orchestrator | iter-01/70-iteration-summary.md | 대기 |

## 이력 (최신이 위)
| 일시 | 에이전트 | 내용 |
|------|---------|------|
| 2026-12-24 | 사람 | 게이트: brief 확정 (기기 4종 / 음성 우선 / 무료만) |
| 2026-12-24 | 설정 | Claude Code 단독 구성으로 재편 (.claude/agents 7개, /next·/gate 명령) |
| 2026-12-24 | 설정 | 프레임워크 문서와 템플릿 생성 |
