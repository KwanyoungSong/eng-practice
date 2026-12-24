# eng-practice — Claude Code 멀티 에이전트 Closed-loop 개발 프레임워크

Claude Code 서브에이전트들에게 **정형화된 프롬프트**를 주고, 단계별 결과를 **MD 파일로 주고받으며**
설계 → 개발 → 테스트 → 리뷰 → 보완을 반복(Closed loop)하는 개발 방식의 정의서입니다.
샘플 프로젝트로 **개인 영어회화 튜터 앱**(폰·태블릿용)을 사용합니다.

## 폴더 구조

```
eng-practice/
├── README.md                      ← 지금 이 문서
├── CLAUDE.md                      ← Claude Code가 자동으로 읽는 작업 규칙
├── .claude/
│   ├── agents/                    ← 서브에이전트 7개 (각 파일 = 표준 형식 프롬프트)
│   │   ├── researcher.md   planner.md   architect.md   developer.md
│   │   └── tester.md       reviewer.md  orchestrator.md
│   └── commands/
│       ├── next.md                ← /next : 다음 차례 에이전트 실행
│       └── gate.md                ← /gate : 사람의 게이트 결정 기록
├── docs/
│   ├── 00-prompt-standard.md      ← 실패 없는 프롬프트 표준 형식 (핵심)
│   ├── 01-agents.md               ← 에이전트 구성과 교차 검증 장치
│   ├── 02-workflow-closed-loop.md ← 단계, 게이트, 되돌림 규칙, 이슈 추적
│   └── project-brief.md           ← 샘플 앱(영어회화 튜터) 요구사항 원본
├── templates/                     ← 단계별 산출물(핸드오프 MD) 양식 7종
└── loop/
    ├── STATUS.md                  ← 현재 루프 상태판 (모든 에이전트가 먼저 읽음)
    ├── BACKLOG.md                 ← 이슈/개선 항목 단일 목록
    └── iter-01/                   ← 반복별 실제 산출물이 쌓이는 곳
```

## 사용 방법

1. 이 폴더에서 `claude` 실행 (CLAUDE.md, 에이전트, 명령이 자동 로드됨)
2. `docs/project-brief.md`의 열린 질문에 답한 뒤 `/gate brief 확정`
3. `/next` — 다음 차례 에이전트 한 단계 실행 (`/next auto`는 다음 사람 게이트까지 연속 실행)
4. 게이트에서 검토 후 `/gate A 승인`, `/gate B 진행` 등으로 결정 기록
5. 리뷰에서 나온 이슈는 `BACKLOG.md`에 모이고, orchestrator가 다음 반복 범위를 정해 루프가 다시 돕니다.

```
 Brief ─▶ researcher ─▶ planner(PRD) ─▶ ◆게이트 A(사람)
                                          │
          ┌───────────────────────────────┘
          ▼
   architect ─▶ developer ─▶ tester ─▶ reviewer ─▶ orchestrator ─▶ ◆게이트 B(사람)
     ▲                         │(빌드 실패/S1)                         │
     │                         └──▶ developer                         │
     └──────────────────── 다음 반복(iter-NN+1) ◀─────────────────────┘
```

자세한 내용은 `docs/02-workflow-closed-loop.md`, 에이전트 구성은 `docs/01-agents.md`를 보세요.
