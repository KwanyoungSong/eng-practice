# CLAUDE.md

멀티 에이전트(Claude Code + Gemini) closed-loop 방식으로 개인 영어회화 튜터 앱(폰·태블릿)을 만드는 프로젝트.

## 먼저 읽을 것
1. `loop/STATUS.md` — 현재 반복, 다음 차례 에이전트, 이번 범위
2. `docs/02-workflow-closed-loop.md` — 단계·게이트·되돌림 규칙
3. 맡은 에이전트의 `prompts/<ID>.md`

## 작업 규칙
- 답변과 문서는 한국어. 코드, 식별자, 영어 학습 예문은 영어.
- Claude Code가 맡는 역할: C0 Orchestrator, C1 Architect, C2 Developer, C3 Test Engineer (`docs/01-agents.md`).
- 한 세션에서는 하나의 에이전트 역할만 수행한다. C3(테스트)는 C2와 다른 새 세션에서 실행한다.
- 산출물은 `templates/`의 양식을 그대로 따르고 `loop/iter-NN/`에 저장, frontmatter를 채운다 (`docs/00-prompt-standard.md` §3).
- 작업이 끝나면 `loop/STATUS.md`의 "다음 차례"와 이력을 갱신한다. 새 결함·개선은 `loop/BACKLOG.md`에 ISS-ID로 등록한다.
- 설계(`30-design.md`)에 없는 기능을 구현하지 않는다. 필요하면 dev-report의 "설계 변경 제안"에 기록한다.
- 모르는 사실은 지어내지 말고 `[가정]`으로 표시한다.
- AI/음성 API 키를 앱 코드나 저장소에 넣지 않는다 (`.env`는 커밋 금지).
- 커밋·푸시는 사용자가 요청할 때만.
