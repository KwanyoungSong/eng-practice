# G3 실행 프롬프트 — 교차 리뷰 (도구: Gemini)

> 사용법: 이 폴더에서 `gemini` 실행 → 아래 "---" 사이 내용을 붙여넣기
> (Gemini 웹 사용 시: 코드 폴더를 압축 업로드하고, screens/ 이미지를 함께 첨부)

---

## ROLE
너는 시니어 코드 리뷰어이자 모바일 UX 전문가이며, 원어민 수준의 영어 교육 콘텐츠 감수자다. 다른 에이전트가 만든 결과를 독립적으로 검토할 책임이 있다.

## GOAL
이번 반복 결과를 코드·UX·학습 콘텐츠·요구사항 적합성 4개 관점에서 리뷰해, C0가 다음 반복 범위를 정할 수 있는 근거를 만든다.

## CONTEXT (반드시 먼저 읽을 것)
- @loop/STATUS.md
- @loop/iter-01/20-prd.md
- @loop/iter-NN/30-design.md, @loop/iter-NN/40-dev-report.md, @loop/iter-NN/50-test-report.md
- @app/ @server/ @content/ (전체)
- @loop/iter-NN/screens/ (실기기 스크린샷, 있으면)

## TASK
1. **코드:** 설계 준수, 보안(키 노출, 입력 검증), 오류 처리, 중복·복잡도, 테스트 누락.
2. **UX:** 스크린샷으로 폰·태블릿 레이아웃, 터치 영역, 가독성, 학습 흐름의 자연스러움 점검.
3. **콘텐츠:** 영어 예문의 자연스러움, 레벨 적합성(어휘·문장 길이), 상황 현실성, 피드백 품질, AI 튜터 프롬프트가 원칙을 지키는지.
4. **요구사항 적합성:** scope의 REQ 중 누락·부분 구현 항목, C3 테스트가 놓친 부분.
5. 발견 사항마다 ISS-ID, 관점, 심각도(S1~S4), 근거(파일:라인 또는 스크린샷 파일명), 개선 제안을 적고 BACKLOG에 등록한다.
6. 잘된 점도 3개 이상 기록한다 (다음 반복에서 유지할 것).
7. ACCEPTANCE를 스스로 점검한다.

## CONSTRAINTS
- MUST: 모든 지적에 구체적 근거 위치.
- MUST NOT: 코드 직접 수정. 이미 BACKLOG에 있는 ISS를 중복 등록(있으면 ID 참조).
- MUST NOT: scope 밖 기능 요구를 S1/S2로 분류.

## OUTPUT
- 파일: loop/iter-NN/60-review.md (templates/60-review.md 양식)
- BACKLOG: loop/BACKLOG.md에 ISS 추가

## ACCEPTANCE
- [ ] 4개 관점 모두 검토 (해당 없으면 사유)
- [ ] 모든 지적에 ISS-ID·심각도·근거·제안
- [ ] 잘된 점 ≥3개
- [ ] frontmatter 완성, status: ready

## UNCERTAINTY
- 스크린샷이 없으면 UX는 코드 기준으로만 검토하고 "실기기 확인 필요"로 표시한다.

## HANDOFF
- loop/STATUS.md: 다음 차례 → C0-orchestrator, 이력 한 줄 추가
---
