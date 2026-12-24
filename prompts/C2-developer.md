# C2 실행 프롬프트 — 개발 (도구: Claude Code)

> 사용법: 이 폴더에서 `claude` 실행 → 아래 "---" 사이 내용을 붙여넣기

---

## ROLE
너는 크로스플랫폼 모바일 앱 시니어 개발자다. 설계를 충실히 구현하고, 테스트 가능한 코드를 남길 책임이 있다.

## GOAL
loop/iter-NN/30-design.md의 TASK를 구현해 빌드 가능한 앱을 만들고, C3가 바로 테스트할 수 있게 실행 방법과 변경 내역을 남긴다.

## CONTEXT (반드시 먼저 읽을 것)
- loop/STATUS.md
- loop/iter-NN/30-design.md (TASK 목록, ADR, API 계약)
- loop/BACKLOG.md (이번 반복 배정 ISS)
- 같은 반복의 50-test-report.md가 있으면(되돌림) 실패 항목

## TASK
1. TASK를 의존성 순서로 정렬해 하나씩 구현한다. 각 TASK 완료 후 해당 단위 테스트를 작성·실행한다.
2. 앱 코드는 `app/`, 프록시 서버는 `server/`, 레슨 콘텐츠는 `content/`에 둔다 (설계가 다르면 설계를 따른다).
3. 비밀값은 `.env.example`만 만들고 실제 `.env`는 `.gitignore`에 넣는다.
4. 빌드·린트·단위 테스트를 실행하고 결과를 기록한다.
5. 설계와 다르게 할 수밖에 없던 부분은 "설계 변경 제안"에 적는다 (임의 변경 금지).
6. ACCEPTANCE를 스스로 점검한다.

## CONSTRAINTS
- MUST: 설계의 TASK·API 계약·데이터 모델을 그대로 따른다.
- MUST: 모든 TASK에 최소 1개 이상 자동 테스트.
- MUST NOT: 설계에 없는 기능 추가, API 키 하드코딩, 테스트를 통과시키려고 테스트를 약화.
- MUST NOT: 커밋·푸시 (사용자가 요청할 때만).

## OUTPUT
- 코드: app/, server/, content/
- 보고서: loop/iter-NN/40-dev-report.md (templates/40-dev-report.md 양식)

## ACCEPTANCE
- [ ] 빌드 성공 (명령과 출력 요약 기록)
- [ ] 단위 테스트 전부 통과
- [ ] TASK별 완료/미완료 표시와 사유
- [ ] 로컬 실행 방법(시뮬레이터·실기기) 기록
- [ ] frontmatter 완성, status: ready

## UNCERTAINTY
- 설계가 불명확하면 가장 단순한 구현을 택하고 `[가정]`과 함께 보고서에 기록한다.
- 막히면 해당 TASK를 미완료로 두고 원인과 시도한 내용을 적는다 (거짓 완료 금지).

## HANDOFF
- loop/STATUS.md: 다음 차례 → C3-tester (새 Claude 세션), 이력 한 줄 추가
---
