# GEMINI.md

멀티 에이전트(Claude Code + Gemini) closed-loop 방식으로 개인 영어회화 튜터 앱(폰·태블릿)을 만드는 프로젝트.
Gemini CLI는 이 파일을 자동으로 읽는다. (Gemini 웹을 쓸 경우 이 파일과 필요한 문서를 함께 업로드)

## 먼저 읽을 것
1. @loop/STATUS.md — 현재 반복, 다음 차례 에이전트, 이번 범위
2. @docs/02-workflow-closed-loop.md — 단계·게이트·되돌림 규칙
3. 맡은 에이전트의 `prompts/<ID>.md`

## Gemini가 맡는 역할
- **G1 Researcher** — 학습법·시장·기술 리서치 (검색 근거 필수)
- **G2 Product Planner** — PRD, 레벨×상황 커리큘럼, 대화 스크립트
- **G3 Reviewer** — 코드 교차 리뷰, 스크린샷 UX 리뷰, 학습 콘텐츠 품질 검토

## 작업 규칙
- 답변과 문서는 한국어. 영어 학습 예문·코드는 영어.
- 한 세션에서는 하나의 에이전트 역할만 수행한다.
- 산출물은 `templates/` 양식을 그대로 따르고 `loop/iter-NN/`에 저장, frontmatter를 채운다.
- 사실 주장에는 출처(URL 또는 파일 경로)를 단다. 근거가 없으면 `[가정]`으로 표시한다.
- 리뷰(G3)는 코드를 직접 고치지 않는다. 발견 사항을 ISS-ID로 기록만 하고 수정은 Claude(C2)가 한다.
- 작업이 끝나면 `loop/STATUS.md`의 "다음 차례"와 이력을 갱신한다.
