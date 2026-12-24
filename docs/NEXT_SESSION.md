# 다음 세션 시작 안내 (NEXT_SESSION)

> 마지막 기록: 2026-12-24 · 기준 커밋: `9d81163` (origin/main과 동기화됨)
> 상세 상태는 항상 `loop/STATUS.md`가 기준이다. 이 문서는 "어디서 어떻게 이어 갈지"만 요약한다.

## 1. 지금 위치
- **반복:** iter-02 시작 직후 (iter-01은 게이트 B 선택지 1 승인으로 종료, S2 2건 이월)
- **다음 차례:** **architect** — `loop/iter-02/30-design.md` 작성 (iter-01 30-design r2를 기준으로 바뀐 부분만 개정)
- **병행:** **planner** — `loop/iter-02/21-lessons-patch.md` (ISS-007·004·017, ISS-003 표기). architect의 ISS-008·ISS-003 결정을 입력으로 받으므로 architect가 먼저 결정을 내리거나 동시에 시작
- **그다음:** developer → tester → reviewer → orchestrator(판정) → 게이트 B(사람)

## 2. 재개 방법
```
cd ~/aiproject/eng-practice
git pull            # 다른 기기에서 작업했을 때만
claude
```
1. 새 세션에서는 `.claude/agents/`(7개)와 `/next`, `/gate` 명령이 정식으로 로드된다 → **도구 제한이 실제로 적용된다.**
2. `/next` → architect 실행. planner는 "planner 에이전트로 loop/STATUS.md 병행 작업을 수행해줘"로 따로 실행.
3. 이후 `/next` 반복 (또는 `/next auto`로 다음 게이트까지).

## 3. iter-02 목표와 범위 (요약)
| 우선순위 | ISS | 핵심 |
|---------|-----|------|
| P0 (S2) | 006, 011 | 12턴 대화 시 history 25 > 프록시 상한 24로 피드백 실패 / iPhone 키보드가 입력창을 가림 |
| P1 (S3) | 003, 007, 008, 009, 010, 012, 013, 014, 015, 016 | 마무리 대사 시점, 피드백에 목표 표현 누락, 역할극 TTS 속도 고정 등 |
| P2 (S4) | 002, 004, 005, 017~021, 024 | 콘텐츠 다듬기, 터치 영역, 남은 Android 코드 정리 |

- 보류: ISS-022(한국어 음성 인식, MVP 밖), ISS-023(실기기 측정 후 재판정)
- 목표: S2 = 0, 자동 테스트 100%, 12턴 대화 → 피드백 → 복습 카드 경로 완주

## 4. 사람이 할 일 / 답할 것
- [ ] **환경 준비** (실기기·실키 TASK 9건, 수동 22항목의 전제)
  - Xcode 26.4+ 설치 (App Store), Apple 계정 로그인, CocoaPods
  - Cloudflare 무료 계정 → `wrangler login`
  - Gemini API 키 발급: https://aistudio.google.com/app/apikey 의 "Create API key" (`AIza…`로 시작. `4/0A…`는 로그인 코드라 키가 아님). 채팅에 붙여넣지 말 것
- [ ] **D4:** iPhone·iPad의 iOS/iPadOS 버전
- [ ] **ISS-022·023 보류 동의** 여부 (답 전까지 보류 유지)

## 5. 환경 사실 (이 Mac)
- Intel x86_64, macOS 26.5
- Node v26.15.1 / npm: `~/.local/node`에 설치, `~/.local/bin`에 링크 (Homebrew는 `/usr/local/libexec` 권한 문제로 사용 안 함, `~/.zshrc`는 root 소유라 수정 불가)
- Xcode 없음(Command Line Tools만), CocoaPods 없음
- Gemini CLI 설치됨(0.74.1)이지만 무료 개인 계정은 2026-06-18부터 Antigravity로 이전되어 **사용하지 않음** → 프레임워크는 Claude Code 단독으로 재편됨
- Android는 2026-12-24 범위 제외 (크로스플랫폼 구조는 유지)

## 6. 지난 세션의 주의 사항
- 지난 세션은 에이전트 정의를 로드하기 전이라 각 역할을 **일반 서브에이전트로 대신 실행**했다. 그래서 정의의 `tools` 제한이 걸리지 않았고, 일부 에이전트가 읽기용 Bash를 썼다(파일 수정 위반은 없음, git diff로 확인). 새 세션에서는 정식 에이전트로 실행할 것.
- tester·reviewer 후에는 `git diff --stat -- app proxy`로 제품 코드가 바뀌지 않았는지 확인한다.
- 커밋 전 비밀키 검사는 일치가 있으면 커밋을 멈추도록 `&&`로 연결한다. (지난 커밋의 일치 1건은 테스트 보고서에 적힌 검색 패턴 문자열로, 실제 키 아님)

## 7. 진행 이력 요약
| 단계 | 결과 |
|------|------|
| 프레임워크 | 프롬프트 표준 9블록, 에이전트 7개, closed-loop 워크플로, 템플릿 7종 |
| iter-01 리서치 | 학습법 7개, 무료+음성 우선 = 기기 내장 STT/TTS + Gemini 무료 + Cloudflare Workers 프록시 |
| iter-01 PRD | REQ 27개(MVP 19), 레슨 9개(-01), 게이트 A 승인 |
| iter-01 설계 | Expo(React Native), ADR 9개, TASK 47개(Android 제외 후 46) |
| iter-01 개발 | 완료 37 / 부분 8 / 미완료 2, 앱·프록시 테스트 284건 |
| iter-01 테스트 | 345/356 통과(96.9%), ISS-006(S2)·007 |
| iter-01 리뷰 | ISS-008~023 (S2 ISS-011) |
| iter-01 판정 | 종료 조건 미충족 → 게이트 B 선택지 1(이월) 승인, ISS-001 해결 |
