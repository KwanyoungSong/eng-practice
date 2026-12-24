---
doc_id: iter-NN/30-design
stage: design
iteration: NN
author_agent: C1-architect
inputs: [iter-01/20-prd]
status: draft            # draft | ready | approved | rejected | blocked
next_agent: C2-developer
issues_closed: []
issues_opened: []
updated: YYYY-MM-DD
---

# 30. 기술 설계

## 1. 이번 반복 범위 (REQ / ISS)

## 2. ADR (설계 결정 기록)
### ADR-001 <제목>
- 맥락:
- 선택지:
- 결정:
- 결과·트레이드오프:

## 3. 시스템 구성도
```mermaid
flowchart LR
  App[모바일 앱] --> Proxy[프록시 서버]
  Proxy --> LLM[LLM API]
  Proxy --> Speech[STT/TTS API]
```

## 4. 화면 목록과 네비게이션
| 화면 ID | 이름 | 관련 REQ | 폰 레이아웃 | 태블릿 레이아웃 |
|---------|------|---------|-----------|---------------|

## 5. 데이터 모델 / 콘텐츠 스키마

## 6. API 계약 (프록시)
| 메서드 | 경로 | 요청 | 응답 | 오류 |
|--------|------|------|------|------|

## 7. AI 튜터 프롬프트 템플릿 위치·구성

## 8. 상용화 확장 포인트 (인터페이스만)
(인증, 사용량 측정·한도, 결제 연동 지점, AI 제공자 어댑터)

## 9. 보안·비용

## 10. 추적표와 TASK
| TASK ID | 내용 | 관련 REQ/ISS | 의존 | 완료 기준 |
|---------|------|-------------|------|----------|

## 11. 열린 질문 / [가정]
