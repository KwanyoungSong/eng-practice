# 00. 프롬프트 표준 형식 (Prompt Standard v1)

AI의 결과물이 흔들리는 원인은 대부분 **모호한 목표, 빠진 맥락, 정해지지 않은 출력 형식, 완료 기준 부재**입니다.
이 문서는 모든 에이전트 프롬프트가 따르는 **9개 블록 표준**을 정의합니다. `.claude/agents/`의 모든 서브에이전트 정의가 이 형식을 따릅니다.

---

## 1. 9개 블록 구조

| # | 블록 | 목적 | 빠지면 생기는 실패 |
|---|------|------|-------------------|
| 1 | `ROLE` 역할 | 관점과 전문성 고정 | 일반론, 얕은 답 |
| 2 | `GOAL` 목표 | 한 문장으로 "무엇을 왜" | 엉뚱한 방향으로 확장 |
| 3 | `CONTEXT` 입력 | 읽어야 할 파일 경로, 이전 단계 결과 | 앞 단계와 모순, 지어내기 |
| 4 | `TASK` 작업 단계 | 번호 매긴 순서 | 단계 누락, 순서 뒤섞임 |
| 5 | `CONSTRAINTS` 제약 | 해야 할 것 / 하면 안 되는 것 | 범위 초과, 금지 기술 사용 |
| 6 | `OUTPUT` 출력 | 파일 경로 + 템플릿 + 형식 | 매번 다른 형식, 다음 단계가 못 읽음 |
| 7 | `ACCEPTANCE` 완료 기준 | 검증 가능한 체크리스트 | "다 했다"는데 안 된 상태 |
| 8 | `UNCERTAINTY` 모호성 처리 | 모를 때 행동 규칙 | 그럴듯한 거짓(환각) |
| 9 | `HANDOFF` 인계 | 다음 에이전트, STATUS 갱신 | 루프가 끊김 |

---

## 2. 표준 템플릿 (복사해서 사용)

```markdown
# [에이전트ID] 실행 프롬프트 — <단계명>

## ROLE
너는 <분야>의 <경력/관점> 전문가다. <이 프로젝트에서 맡은 책임 한 줄>.

## GOAL
<산출물>을 만들어, <다음 단계/사용자>가 <무엇을> 할 수 있게 한다.

## CONTEXT (반드시 먼저 읽을 것)
- loop/STATUS.md — 현재 반복 번호(NN)와 범위
- <이전 단계 산출물 경로>
- loop/BACKLOG.md — 이번 반복에 배정된 이슈
- (필요 시) docs/project-brief.md

## TASK
1. ...
2. ...
3. 산출물 작성 후 ACCEPTANCE 항목을 스스로 점검한다.

## CONSTRAINTS
- MUST: ...
- MUST NOT: ...
- 범위: 이번 반복(STATUS.md의 scope)에 포함된 항목만.

## OUTPUT
- 파일: loop/iter-NN/<번호>-<이름>.md
- 양식: templates/<템플릿>.md 를 그대로 따른다 (섹션 삭제 금지, 해당 없으면 "해당 없음").
- 언어: 한국어. 코드/식별자/영어 학습 예문은 영어.

## ACCEPTANCE (모두 충족해야 status: ready)
- [ ] ...
- [ ] 모든 주장에 근거(출처 URL, 파일 경로, 테스트 결과) 표기
- [ ] 템플릿의 모든 섹션 존재

## UNCERTAINTY
- 정보가 없으면 지어내지 말고 `[가정]` 태그로 명시하고 "열린 질문" 섹션에 올린다.
- 입력 문서끼리 충돌하면 작업을 멈추지 말고, 최신 승인 문서를 따르되 충돌을 "열린 질문"에 기록한다.
- 결정에 사람 판단이 꼭 필요하면 status: blocked 로 두고 이유를 적는다.

## HANDOFF
- loop/STATUS.md 의 "다음 차례"를 <다음 에이전트ID>로 바꾸고 이력에 한 줄 추가.
- 산출물 frontmatter의 next_agent 를 채운다.
```

---

## 3. 산출물 공통 frontmatter (에이전트 간 통신 규약)

모든 산출물 MD의 맨 위에 둡니다. 다음 에이전트는 **이것만 보고도** 무엇을 해야 하는지 알 수 있어야 합니다.

```yaml
---
doc_id: iter-01/30-design        # 반복/파일명
stage: design                    # research | prd | design | dev | test | review | summary
iteration: 1
author_agent: architect
inputs: [iter-01/20-prd]         # 근거로 삼은 문서
status: ready                    # draft | ready | approved | rejected | blocked
next_agent: developer
issues_closed: []                # 이번 문서로 해결한 BACKLOG ID
issues_opened: [ISS-004]         # 새로 발견해 BACKLOG에 올린 ID
updated: 2026-12-24
---
```

---

## 4. 실패를 막는 10가지 작성 규칙

1. **목표는 한 문장**: "좋은 앱 설계" ❌ → "MVP 화면 5개와 데이터 모델을 정의해 developer가 바로 구현할 수 있게 한다" ✅
2. **입력은 경로로**: "이전 내용 참고" ❌ → `loop/iter-01/20-prd.md` ✅
3. **출력 형식은 템플릿으로 고정**: 자유 서술 금지, 섹션 이름 고정.
4. **완료 기준은 검증 가능하게**: "품질 높게" ❌ → "`npm test` 통과, 커버리지 70% 이상" ✅
5. **MUST NOT을 명시**: 금지사항이 없으면 AI는 범위를 넓힌다.
6. **모르면 `[가정]`**: 환각을 막는 가장 효과적인 장치.
7. **한 프롬프트 = 한 단계 = 한 산출물**: 여러 단계를 한 번에 시키지 않는다.
8. **예시 1개 포함**: 원하는 수준의 예시(few-shot)가 형식 편차를 크게 줄인다.
9. **자기 점검 단계 포함**: TASK 마지막에 ACCEPTANCE 셀프 체크.
10. **ID로 추적**: 요구사항 `REQ-xxx`, 이슈 `ISS-xxx`, 테스트 `TC-xxx`로 문서 간 연결.

---

## 5. 나쁜 예 → 좋은 예

**나쁜 예**
> 영어회화 앱 만들어줘. 레벨이랑 상황별로 나눠서. 잘 부탁해.

**좋은 예 (요약)**
> ROLE: 모바일 앱 아키텍트 / GOAL: PRD(iter-01/20-prd.md)의 REQ-001~012를 구현 가능한 설계로 변환 /
> CONTEXT: STATUS.md, 20-prd.md / OUTPUT: loop/iter-01/30-design.md (templates/30-design.md 양식) /
> ACCEPTANCE: 모든 REQ가 설계 요소에 매핑됨, 화면 목록·데이터 모델·API 계약 포함 /
> MUST NOT: PRD에 없는 기능 추가, API 키를 앱에 포함 / UNCERTAINTY: 불명확하면 [가정] 표기

---

## 6. Claude Code 서브에이전트에 적용하기

표준 9개 블록은 서브에이전트 정의 파일(`.claude/agents/<이름>.md`)의 **본문**이 됩니다.

```markdown
---
name: architect                      # 호출 이름 (소문자·하이픈)
description: 3단계 설계. ...          # 언제 이 에이전트를 쓰는지 — 디스패처가 보고 고름
tools: Read, Grep, Glob, Write, Edit  # 역할에 필요한 도구만 (생략하면 전부 허용)
# model: opus                         # 선택: 다른 모델로 교차 검증 강화
---

## ROLE
...
## HANDOFF
...
```

| 항목 | 방법 |
|------|------|
| 자동 로드 | 이 폴더에서 `claude` 실행 시 `CLAUDE.md`, `.claude/agents/`, `.claude/commands/`가 로드됨 |
| 실행 | `/next`가 STATUS를 보고 해당 에이전트를 호출. 직접 부르려면 "architect 에이전트로 iter-01 설계를 해줘" |
| 독립성 | 서브에이전트는 빈 컨텍스트에서 시작 → CONTEXT 블록의 파일 목록이 곧 그 에이전트가 아는 전부 |
| 역할 분리 | `tools`로 권한 제한 (예: reviewer는 Bash 없음) |
| 결과 보고 | HANDOFF에 "마지막 응답" 형식을 정해 두면 디스패처가 짧게 확인 가능 |
| 확인·수정 | `/agents` 명령으로 목록 확인과 편집 |
