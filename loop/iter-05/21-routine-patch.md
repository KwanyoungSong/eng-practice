---
doc_id: iter-05/21-routine-patch
stage: prd
iteration: 05
author_agent: planner
inputs: [loop/STATUS, loop/BACKLOG, iter-04/60-review, iter-01/20-prd (r3), iter-01/10-research]
status: ready            # draft | ready | approved | rejected | blocked
next_agent: developer    # [4]에서 반영. 게이트 A와 [3] 설계가 먼저다
issues_closed: []
issues_opened: []
updated: 2026-12-25
---

# 21. 오늘의 루틴 문구 패치 (iter-05, ISS-067)

> 대상: `app/content/routine.json`의 `steps[].methodName` 6개. 오늘의 루틴 화면에 그대로 보이는 글자다.
> 이유: 리서치 문서의 내부 번호("M4·M5")와 "ASR"·"recast"·"청크"는 사용자가 알 수 없다.
> `id`, `nameKo`, `whyKo`, `minutes`, `schemaVersion`은 바꾸지 않는다. `whyKo`는 읽어 봤고 고칠 용어가 없다.

## A. 바꿀 문구
| id | 지금 `methodName` | 새 `methodName` | 근거 (화면에 표시하지 않음) |
|----|------------------|----------------|--------------------------|
| review | 간격 반복·청크 (M4·M5) | 간격을 두고 반복하기 | 10-research §1 M4, M5 |
| listen | 이해 가능한 입력·청크 (M3·M5) | 내 수준에 맞는 영어 듣기 | 10-research §1 M3, M5 |
| shadow | 쉐도잉·ASR 피드백 (M7·M6) | 따라 말하기 (쉐도잉) | 10-research §1 M7, M6 |
| roleplay | 과제 중심 역할극·recast (M2·M1) | 목표가 있는 역할극 | 10-research §1 M2, M1 |
| feedback | 대화 후 교정·다시 말하기 (M1) | 고친 문장 다시 말하기 | 10-research §1 M1 |
| wrapup | 간격 반복 (M4) | 복습 날짜 정하기 | 10-research §1 M4 |

- 여섯 단계 모두 방법 이름이 남으므로 REQ-004("왜 이 방법인가" 설명과 근거 방법 이름)를 계속 만족한다.

## B. 확인 기준 ([4] 반영 뒤)
- Given 레벨별 오늘의 루틴 화면, When 6단계를 보면, Then A의 새 문구가 그대로 보인다.
- `routine.json`의 화면 문구에 `M` + 숫자, "ASR", "recast"가 0건이다.
- `npm run validate:content`가 통과하고 레벨별 합계는 15분 그대로다.
