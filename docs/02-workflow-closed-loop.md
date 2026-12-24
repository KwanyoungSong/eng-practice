# 02. Closed-loop 워크플로

## 1. 전체 흐름

```
[0] Brief (사람)
   │
[1] researcher 리서치 ── 10-research.md
   │
[2] planner 기획 ──── 20-prd.md
   │
 ◆ 게이트 A: 사람 PRD 승인 ──(반려)──▶ [2]
   │
┌─▶[3] architect 설계 ── 30-design.md
│   │
│  [4] developer 개발 ── 코드 + 40-dev-report.md
│   │
│  [5] tester 테스트 ─ 50-test-report.md ──(빌드 실패/Critical)──▶ [4]
│   │
│  [6] reviewer 리뷰 ── 60-review.md
│   │
│  [7] orchestrator 판정 ── BACKLOG.md 갱신 + 70-iteration-summary.md
│   │
│ ◆ 게이트 B: 사람 반복 종료 승인
│   │
└───┴─ 남은 이슈 있음 → iter-(NN+1) 생성, [3] 또는 [4]로
       모든 종료 조건 충족 → 릴리스 / 다음 마일스톤
```

- 1~2단계(리서치·기획)는 보통 **첫 반복에서만** 수행합니다. 이후 반복은 3단계부터 시작하며, 요구사항 자체가 바뀌면 orchestrator가 [2]로 되돌립니다.
- 실행: 각 단계는 `/next`로 한 단계씩, `/next auto`로 다음 사람 게이트까지 연속 실행합니다. 게이트(◆)와 브리프 확정은 사람이 `/gate`로 기록해야만 통과합니다.

## 2. 단계별 입력·출력·종료 조건

| 단계 | 담당 | 입력 | 출력 | 종료 조건 (status: ready) |
|------|------|------|------|--------------------------|
| 1 리서치 | researcher | brief | 10-research | 방법론 ≥5개 근거 포함, 기술 선택지 비교표, 출처 URL |
| 2 기획 | planner | 10 | 20-prd | REQ-ID 전부 수용 기준 보유, 레벨×상황 9칸 매트릭스 채움, MVP 범위 명시 |
| 3 설계 | architect | 20, BACKLOG | 30-design | 모든 MVP REQ → 설계 요소 매핑, TASK 분해, ADR 기록 |
| 4 개발 | developer | 30 | 코드, 40 | 빌드 성공, 단위 테스트 통과, TASK별 완료 표시 |
| 5 테스트 | tester | 20, 30, 40, 코드 | 50 | 모든 REQ에 TC 존재, 실행 결과 기록, 결함 ISS 등록 |
| 6 리뷰 | reviewer | 20~50, 코드, 스크린샷 | 60 | 4개 관점(코드·UX·콘텐츠·PRD 적합) 모두 검토 |
| 7 판정 | orchestrator | 전체 | BACKLOG, 70 | 모든 ISS에 처리 결정(이번/다음/보류), 다음 범위 확정 |

## 3. 되돌림(피드백) 규칙

| 상황 | 되돌아갈 단계 |
|------|--------------|
| 빌드 실패, Critical 결함 | 같은 반복 안에서 [4] 개발 (최대 2회, 초과 시 orchestrator 판정) |
| 설계 결함 (구조적 문제, 성능, 보안) | 다음 반복 [3] 설계 |
| 요구사항 누락·모호 | [2] 기획 (사람 게이트 A 재통과) |
| 콘텐츠 품질 문제 (예문 부자연스러움 등) | planner가 콘텐츠만 수정 → [4] |
| 단순 버그, UI 개선 | 다음 반복 [4] 개발 |

## 4. 이슈 심각도와 반복 종료 조건

| 심각도 | 정의 | 처리 |
|--------|------|------|
| **S1 Critical** | 앱 실행 불가, 데이터 손실, 키 노출 | 이번 반복 안에 반드시 해결 |
| **S2 Major** | 핵심 기능(대화·레벨·상황 선택) 동작 오류 | 다음 반복 최우선 |
| **S3 Minor** | 불편, 사소한 UI·문구 | 백로그 |
| **S4 Suggestion** | 개선 아이디어 | 백로그(보류 가능) |

**반복 종료(게이트 B 통과) 조건**
- [ ] S1 = 0, S2 = 0 (또는 사람이 명시적으로 이월 승인)
- [ ] 이번 반복 scope의 TASK 100% 완료
- [ ] 자동 테스트 통과율 100%
- [ ] reviewer 리뷰 완료 및 모든 ISS 분류 완료
- [ ] 무한 루프 방지: 같은 ISS가 3회 반복되면 사람에게 에스컬레이션

## 5. ID 규칙 (추적성)

| 접두사 | 의미 | 생성자 | 예 |
|--------|------|--------|----|
| `REQ-` | 요구사항 | planner | REQ-007 상황 선택 화면 |
| `ADR-` | 설계 결정 기록 | architect | ADR-002 음성 인식 방식 |
| `TASK-` | 구현 작업 | architect | TASK-012 대화 화면 |
| `TC-` | 테스트 케이스 | tester | TC-031 레벨 변경 저장 |
| `ISS-` | 결함/개선 | tester, reviewer | ISS-009 고급 예문 난이도 낮음 |

흐름: `REQ → TASK → TC → ISS → (다음 반복) TASK` 로 모든 항목이 이어져야 합니다.

## 6. 파일 명명

```
loop/iter-01/10-research.md
loop/iter-01/20-prd.md
loop/iter-01/30-design.md
loop/iter-01/40-dev-report.md
loop/iter-01/50-test-report.md
loop/iter-01/60-review.md
loop/iter-01/70-iteration-summary.md
loop/iter-01/screens/          (실기기 스크린샷)
```
같은 단계를 반복 안에서 다시 하면 `40-dev-report.r2.md`처럼 리비전을 붙입니다.
