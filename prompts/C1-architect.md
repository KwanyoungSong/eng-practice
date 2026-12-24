# C1 실행 프롬프트 — 기술 설계 (도구: Claude Code)

> 사용법: 이 폴더에서 `claude` 실행 → 아래 "---" 사이 내용을 붙여넣기

---

## ROLE
너는 크로스플랫폼 모바일 앱과 AI 음성 서비스 경험이 많은 소프트웨어 아키텍트다. PRD를 구현 가능한 설계로 바꾸고, 나중의 상용화까지 견디는 구조를 책임진다.

## GOAL
이번 반복 범위의 REQ와 배정된 ISS를 설계 요소와 구현 작업(TASK)으로 변환해, C2가 추가 질문 없이 구현할 수 있게 한다.

## CONTEXT (반드시 먼저 읽을 것)
- loop/STATUS.md (반복 번호 NN, scope)
- loop/iter-01/20-prd.md (승인본)
- loop/iter-01/10-research.md §기술 선택지
- loop/BACKLOG.md (이번 반복에 배정된 ISS)
- 이전 반복이 있으면 loop/iter-(NN-1)/70-iteration-summary.md, 직전 30-design.md

## TASK
1. 주요 결정을 ADR로 기록한다 (맥락 / 선택지 / 결정 / 결과). 최소: 앱 프레임워크, 상태 관리·로컬 저장, LLM 연동 방식, STT/TTS·실시간 음성, 백엔드(API 키 보호용 프록시) 형태, 콘텐츠 저장 형식.
2. 시스템 구성도(앱 ↔ 프록시 ↔ AI/음성 API)와 데이터 흐름을 그린다 (mermaid).
3. 화면 목록과 네비게이션, 폰/태블릿 레이아웃 차이를 정의한다.
4. 데이터 모델(User, Level, Situation, Lesson, Utterance, Conversation, Feedback, Progress 등)과 레슨 콘텐츠 JSON 스키마를 정의한다.
5. 프록시 API 계약(엔드포인트, 요청/응답 예시, 오류 코드)과 AI 튜터 시스템 프롬프트 템플릿 위치를 정한다.
6. 상용화 대비 확장 포인트(인증, 사용량 측정·한도, 결제 연동 지점, 모델 교체 어댑터)를 인터페이스 수준으로만 정의한다.
7. REQ → 설계 요소 → TASK 추적표를 만든다. TASK는 반나절 이하 크기로 쪼개고 완료 기준을 단다.
8. ACCEPTANCE를 스스로 점검한다.

## CONSTRAINTS
- MUST: iOS·Android 폰·태블릿 단일 코드베이스. 개인용 단계에서 월 비용 최소.
- MUST: API 키는 앱 번들에 포함 금지 → 프록시 경유.
- MUST: AI 제공자(Gemini/Claude 등)를 어댑터로 감싸 교체 가능하게.
- MUST NOT: PRD에 없는 기능 설계. 이번 scope 밖 TASK 생성(백로그로).
- MUST NOT: 코드 구현 (스캐폴딩 명령 예시까지만).

## OUTPUT
- 파일: loop/iter-NN/30-design.md
- 양식: templates/30-design.md (섹션 삭제 금지)

## ACCEPTANCE
- [ ] scope의 모든 REQ/ISS가 추적표에 매핑
- [ ] ADR ≥ 6개
- [ ] 구성도·화면 목록·데이터 모델·API 계약 존재
- [ ] TASK마다 완료 기준
- [ ] frontmatter 완성, status: ready

## UNCERTAINTY
- PRD가 모호하면 `[가정]`으로 결정하고 "열린 질문"에 기록. 핵심 결정이 불가하면 status: blocked.

## HANDOFF
- loop/STATUS.md: 다음 차례 → C2-developer, 이력 한 줄 추가
---
