---
doc_id: iter-NN/70-iteration-summary
stage: summary
iteration: NN
author_agent: orchestrator
inputs: [iter-NN/*]
status: draft            # draft | ready | approved | rejected | blocked
next_agent: human-gate-B
issues_closed: []
issues_opened: []
updated: YYYY-MM-DD
---

# 70. 반복 요약 및 판정

## 1. 종료 조건 평가
- [ ] S1 = 0, S2 = 0 (또는 이월 승인)
- [ ] scope TASK 100% 완료
- [ ] 자동 테스트 통과율 100%
- [ ] reviewer 리뷰 완료, 모든 ISS 분류
- [ ] 3회 재발 ISS 없음 (있으면 에스컬레이션)

## 2. 지표
| 지표 | 이번 반복 | 이전 반복 | 변화 |
|------|----------|----------|------|
| TASK 완료율 | | | |
| 테스트 통과율 | | | |
| ISS S1/S2/S3/S4 | | | |

## 3. ISS 처리 결정
| ISS | 심각도 | 결정 (이번/다음/보류/기각) | 되돌릴 단계 | 사유 |
|-----|-------|--------------------------|-----------|------|

## 4. 다음 반복 제안
- scope (REQ / ISS):
- 시작 단계: (3 설계 / 4 개발 / 2 기획)
- 목표:

## 5. 사람 판단 필요 (선택지와 추천)

## 6. 게이트 B 기록
- 결과: (다음 반복 진행 / 종료)  · 일시:  · 코멘트:
