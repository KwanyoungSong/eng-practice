# 01. 에이전트 구성 (Claude Code 단독)

모든 역할을 **Claude Code 서브에이전트**로 구성합니다. 정의 파일은 `.claude/agents/<이름>.md`이고, 그 안의 본문이 곧 표준 형식(`00-prompt-standard.md`)을 따른 프롬프트입니다.

## 1. 한 도구로 교차 검증을 유지하는 방법

도구가 하나면 "만든 쪽이 스스로 검증"하는 함정에 빠지기 쉽습니다. 다음 4가지 장치로 막습니다.

| 장치 | 방법 |
|------|------|
| **컨텍스트 분리** | 각 서브에이전트는 빈 컨텍스트에서 시작해 `loop/` 문서만 보고 일한다. tester·reviewer는 developer의 생각 과정을 모른다. |
| **도구 제한** | reviewer는 Bash가 없다(실행·수정 불가). tester는 제품 코드 수정 금지. architect는 코드 작성 금지. |
| **입력 통제** | `/next`는 tester·reviewer에게 앞 단계의 요약·의견을 전달하지 않고 파일 경로만 준다. |
| **반론 역할 부여** | reviewer는 "결함 발견이 기본 임무"이고, 결함 0건인 관점은 판단 근거를 적어야 한다. tester는 dev-report의 "통과" 주장을 직접 재확인한다. |

> 선택 사항 — **모델 다양성:** 서로 다른 모델이 보면 같은 맹점을 덜 공유합니다. 원하면 `reviewer.md` frontmatter에 `model: opus`처럼 developer와 다른 모델을 지정할 수 있습니다 (기본은 메인 세션 모델 상속).

> **단일 진실 공급원:** 에이전트 간 소통은 오직 `loop/` 아래 MD 파일로만 합니다. 채팅으로 정한 내용도 문서에 기록합니다.

## 2. 에이전트 목록 (7개)

| 이름 | 단계 | 입력 | 산출물 | 도구 |
|------|------|------|--------|------|
| **researcher** | 1. 리서치 | `project-brief.md` | `10-research.md` | 읽기·쓰기, 웹 검색 |
| **planner** | 2. 기획 | `10-research.md` | `20-prd.md` | 읽기·쓰기, 웹 검색 |
| **architect** | 3. 설계 | `20-prd.md`, BACKLOG | `30-design.md` | 읽기·쓰기, Bash(환경 확인), 웹 |
| **developer** | 4. 개발 | `30-design.md` | 코드 + `40-dev-report.md` | 전체 |
| **tester** | 5. 테스트 | 20, 30, 40, 코드 | `50-test-report.md`, 테스트 코드 | 읽기·쓰기, Bash (웹 없음) |
| **reviewer** | 6. 리뷰 | 20~50, 코드, 스크린샷 | `60-review.md` | 읽기·쓰기만 (Bash·웹 없음) |
| **orchestrator** | 7. 판정 / 시작 / 범위 | 전체 `loop/` | `70-iteration-summary.md`, STATUS, BACKLOG | 읽기·쓰기, Bash |

메인 Claude 세션은 **디스패처**입니다. `/next`로 다음 에이전트를 부르고 결과를 확인만 하며, 직접 산출물을 쓰지 않습니다.

## 3. 에이전트별 핵심 책임

- **researcher:** 회화 향상에 효과가 검증된 방법(쉐도잉, SRS, 역할극, 즉시 피드백, 발음 평가 등), 레벨↔CEFR, 상황별 장면, 경쟁 앱, 기술·비용 비교. 모든 주장에 출처.
- **planner:** PRD(REQ-ID + Given/When/Then 수용 기준), 레벨×상황 9칸 커리큘럼, 샘플 레슨, AI 튜터 대화 원칙, 무료/유료 전략. 콘텐츠 품질 이슈 수정 담당.
- **architect:** ADR(프레임워크·음성·LLM·프록시 등), 구성도, 화면, 데이터 모델, API 계약, 상용화 확장 포인트, TASK 분해.
- **developer:** TASK 구현 + 단위 테스트, 실행 방법 기록, 되돌림 결함 수정. 설계 밖 기능 금지.
- **tester:** REQ 기준 TC 작성·실행, 수동 체크리스트, 키 노출 검사, ISS 등록, 되돌림/진행 판정.
- **reviewer:** 코드·UX(스크린샷 이미지를 직접 봄)·영어 콘텐츠·요구사항 적합성 4관점 리뷰, ISS 등록.
- **orchestrator:** 종료 조건 판정, ISS 처리 결정, 다음 반복 scope, 새 반복 준비.

## 4. 사람(나)의 역할

| 시점 | 할 일 | 명령 |
|------|-------|------|
| 시작 | `project-brief.md` 열린 질문 답변 | `/gate brief 확정` |
| 게이트 A | PRD 검토 후 승인/반려 | `/gate A 승인` 또는 `/gate A 반려 <사유>` |
| 개발 후 | 실기기 실행, 스크린샷을 `loop/iter-NN/screens/`에 저장, 수동 테스트 | — |
| 게이트 B | `70-iteration-summary.md` 확인 | `/gate B 진행` 또는 `/gate B 종료` |
| 그 외 | 다음 단계 진행 | `/next` (한 단계) / `/next auto` (다음 게이트까지) |
