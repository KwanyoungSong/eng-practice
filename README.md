# eng-practice — AI 멀티 에이전트 Closed-loop 개발 프레임워크

Claude Code와 Gemini에게 **정형화된 프롬프트**를 주고, 단계별 결과를 **MD 파일로 주고받으며**
설계 → 개발 → 테스트 → 리뷰 → 보완을 반복(Closed loop)하는 개발 방식의 정의서입니다.
샘플 프로젝트로 **개인 영어회화 튜터 앱**(폰·태블릿용)을 사용합니다.

## 폴더 구조

```
eng-practice/
├── README.md                     ← 지금 이 문서 (전체 안내)
├── CLAUDE.md                     ← Claude Code가 자동으로 읽는 작업 규칙
├── GEMINI.md                     ← Gemini CLI가 자동으로 읽는 작업 규칙
├── docs/
│   ├── 00-prompt-standard.md     ← 실패 없는 프롬프트 표준 형식 (핵심)
│   ├── 01-agents.md              ← 에이전트 구성과 Gemini / Claude Code 역할 분담
│   ├── 02-workflow-closed-loop.md← 단계, 게이트, 루프 규칙, 이슈 추적
│   └── project-brief.md          ← 샘플 앱(영어회화 튜터) 요구사항 원본
├── prompts/                      ← 에이전트별 실행 프롬프트 (표준 형식 적용)
│   ├── G1-researcher.md
│   ├── G2-planner.md
│   ├── C1-architect.md
│   ├── C2-developer.md
│   ├── C3-tester.md
│   ├── G3-reviewer.md
│   └── C0-orchestrator.md
├── templates/                    ← 단계별 산출물(핸드오프 MD) 양식
│   ├── 10-research.md
│   ├── 20-prd.md
│   ├── 30-design.md
│   ├── 40-dev-report.md
│   ├── 50-test-report.md
│   ├── 60-review.md
│   └── 70-iteration-summary.md
└── loop/
    ├── STATUS.md                 ← 현재 루프 상태판 (모든 에이전트가 먼저 읽음)
    ├── BACKLOG.md                ← 이슈/개선 항목 단일 목록
    └── iter-01/                  ← 반복(iteration)별 실제 산출물이 쌓이는 곳
```

## 사용 방법 (요약)

1. `docs/project-brief.md`를 읽고 내 요구사항과 맞는지 확인·수정합니다.
2. `loop/STATUS.md`에서 **다음 차례 에이전트**를 확인합니다.
3. 해당 도구를 이 폴더에서 실행하고, `prompts/<에이전트>.md`의 **실행 프롬프트**를 붙여 넣습니다.
   - Gemini 차례 → 이 폴더에서 `gemini` 실행 (GEMINI.md 자동 로드)
   - Claude 차례 → 이 폴더에서 `claude` 실행 (CLAUDE.md 자동 로드)
4. 에이전트는 `templates/`의 양식대로 `loop/iter-NN/`에 결과 MD를 쓰고, `STATUS.md`를 갱신합니다.
5. 사람(나)은 **게이트**(PRD 승인, 반복 종료 승인)에서만 승인/반려합니다.
6. 리뷰에서 나온 이슈는 `BACKLOG.md`로 모이고, 오케스트레이터가 다음 반복 범위를 정해 루프가 다시 돕니다.

```
 Brief ─▶ G1 리서치 ─▶ G2 기획(PRD) ─▶ [사람 승인]
                                        │
          ┌─────────────────────────────┘
          ▼
   C1 설계 ─▶ C2 개발 ─▶ C3 테스트 ─▶ G3 리뷰 ─▶ C0 보완 판정
     ▲                                             │
     └──────────── 다음 반복(iter-NN+1) ◀───────────┘
```

자세한 내용은 `docs/02-workflow-closed-loop.md`를 보세요.
