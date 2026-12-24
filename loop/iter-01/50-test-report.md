---
doc_id: iter-01/50-test-report
stage: test
iteration: 01
author_agent: tester
inputs: [iter-01/20-prd, iter-01/30-design, iter-01/40-dev-report]
status: ready            # draft | ready | approved | rejected | blocked
next_agent: reviewer
issues_closed: []
issues_opened: [ISS-006, ISS-007]
updated: 2026-12-24
---

# 50. 테스트 보고서

> 판단 기준: 20-prd §3 REQ 수용 기준·§7 NFR, 30-design §6 API 계약·§10.3 TASK 완료 기준. 40-dev-report는 실행 방법만 참고했고, 거기 적힌 "통과"는 모두 다시 실행해 확인했다(§4).
> 범위 변경: **Android 제외**(ISS-001, docs/project-brief.md §4). Android 관련 항목(NFR-01 Android 2종, NFR-02 48dp, TASK-004, `expo run:android`)은 "범위 제외"로 표시하고 결함으로 세지 않았다.
> 실기기·실키(Xcode, Gemini 키, Cloudflare 계정)가 필요한 항목은 §5 수동 체크리스트로 분리하고 "환경 대기"로 표시했다. 실패로 세지 않는다.

## 1. 판정
- 결과: **리뷰 진행**
- 사유:
  - 빌드·타입 검사·콘텐츠 검증·iOS JS 번들 생성·Worker 번들 dry-run이 모두 성공했다(exit 0). S1(앱 실행 불가·데이터 손실·키 노출)은 0건이다.
  - 자동 TC 356건 중 345건 통과, 11건 실패(96.9%). 실패 11건은 결함 2개로 묶인다.
    - **ISS-006 (S2)**: 최대 12턴을 채운 대화는 피드백을 받을 수 없다. 앱은 이력 25줄(시작 대사 1 + 12턴×2)을 보내는데 프록시 상한이 24줄이라 `400 INVALID_REQUEST`로 거부한다. 레슨 9개 모두 재현된다(TC-P-04 ×9, TC-008-05).
    - **ISS-007 (S3)**: 레슨 9개의 `targetExpressions`에 한국어 뜻(`ko`)이 없다. 그래서 힌트 API가 실패했을 때 나오는 대체 힌트에 초급·중급용 한국어 뜻이 없다(TC-011-04).
  - 규칙(빌드 실패 또는 S1 → 되돌림)에 따라 리뷰로 넘긴다. 단, **S2가 1건 있으므로 반복 종료 조건(docs/02 §4: S1=0·S2=0 또는 사람의 이월 승인)은 아직 충족하지 않는다.** reviewer와 orchestrator는 ISS-006을 이번 반복 안에서 고칠지 판단해야 한다.

## 2. 요약 지표
| 구분 | 전체 TC | 통과 | 실패 | 보류 (환경 대기) | 통과율 |
|------|--------|------|------|----------------|-------|
| 자동: 앱 jest (기존 242 + tester 43) | 285 | 283 | 2 | — | 99.3% |
| 자동: 프록시 vitest (기존 42 + tester 29) | 71 | 62 | 9 | — | 87.3% |
| **자동 합계** | **356** | **345** | **11** | — | **96.9%** |
| tester가 새로 만든 자동 TC만 | 72 | 61 | 11 | — | 84.7% |
| 정적 검사·빌드 (tsc ×2, validate:content, expo export, wrangler dry-run) | 5 | 5 | 0 | — | 100% |
| 보안 점검 (§6) | 6 | 6 | 0 | — | 100% |
| 수동 (실기기·실키, §5) | 22 | — | — | 22 | — |

## 3. 추적표 (REQ → TC)
TC 접두어: `TC-xxx` = tester가 새로 만든 자동 테스트(`app/tests/unit/tester-iter01.test.ts`, `app/tests/component/tester-iter01.test.tsx`, `proxy/tests/tester-contract.test.ts`). `EX:파일` = developer 테스트를 tester가 다시 실행해 통과를 확인한 것. `M-xx` = §5 수동 항목.

| REQ | TC ID | 유형 (정상/경계/오류) | 자동/수동 | 결과 | ISS |
|-----|-------|---------------------|----------|------|-----|
| REQ-001 레벨 진단 | TC-001-01 (64조합 전부 설계 §5.4 규칙 오라클과 일치, 근거 ≥1) / TC-001-02 (전부 어렵다→BEG, 전부 가능→ADV) / TC-001-03 (한국어+영어 원문) / EX:level (건너뛰기→S03) | 정상·경계·오류 | 자동 | 통과 | — |
| REQ-002 레벨 선택·변경 | TC-002-01 (레벨 변경 → TTS 속도·한국어 설명 변경, DB 재오픈 후 유지) / TC-016-02 (레벨 기본값 표) / EX:level, EX:settings | 정상·경계 | 자동 | 통과 | ISS-005(기존, 정책 확인) |
| REQ-003 상황·레슨 목록 | TC-003-01 (9칸 각 ≥1) / TC-003-02 (8문장·대화 4~8줄·표현 5개·maxTurns ≤12) / TC-003-03 (칸이 비면 검증 실패) / TC-003-04 (ContentSource 9칸) / EX:home | 정상·경계·오류 | 자동 | 통과 | — |
| REQ-004 오늘의 루틴 | TC-004-01 (6단계·합 15분·whyKo) / TC-004-02 (BEG 듣기+따라 하기 비중↑, ADV 역할극 7분) / TC-004-03 (복습 0개 → listen부터, 자동 이어짐) / EX:lessonStart | 정상·경계 | 자동 | 통과 | — |
| REQ-005 모범 대화 듣기 | EX:listen (재생 순서·강조·줄 탭·자막 끄기) / M-05 (TTS ≤1초) | 정상·경계 | 자동+수동 | 자동 통과 / 수동 환경 대기 | — |
| REQ-006 따라 하기 | TC-006-01 (72문장 원문 그대로 = 100%) / TC-006-02 (STT형 소문자·무부호 = 100%) / TC-006-03 ("512"="five twelve") / TC-006-04 (80·70·60·50 경계) / TC-006-05 (대소문자·축약형) / TC-006-06 (빈 인식 0%) / TC-006-07 (빠진·다른 단어 구분) / TC-006-08 (2단어 분할) / TC-006-09 (이름 바꿈·iced) / TC-015-03 (최고 점수 유지) / EX:compare, EX:shadow / M-06, M-09 | 정상·경계·오류 | 자동+수동 | 자동 통과 / 수동 환경 대기 | ISS-003(기존, 재발 +1) |
| REQ-007 재생 속도 | EX:listen (0.75 전달), EX:shadow / TC-016-02 (BEG 0.75 기본) | 정상·경계 | 자동 | 통과 | — |
| REQ-008 AI 역할극 | TC-P-01 (레슨 9개 시나리오가 strict 계약 통과) / TC-P-02 (12번째 턴 마무리·shouldEnd) / TC-P-03 (ADV 긴 이력 <32KB) / TC-008-06 (턴 이력 시간순·≤24) / **TC-008-05 (12턴 후 피드백 이력 ≤24)** / EX:roleplay / M-04, M-07 | 정상·경계 | 자동+수동 | **TC-008-05 실패**, 나머지 통과 / 수동 환경 대기 | **ISS-006** |
| REQ-009 텍스트 보조·자막 | EX:roleplay (고치기 input_mode=edited·stt_raw 보존, 키보드 모드, 자막 토글·"자막 보기") | 정상·오류 | 자동 | 통과 | — |
| REQ-010 recast | TC-P-09 (턴 프롬프트에 recast·역할 유지·영어만·BEG 12단어) / EX:prompts (스냅숏) / M-21 (eval-live 실호출) | 정상 | 자동+수동 | 자동 통과 / 수동 환경 대기 | — |
| REQ-011 힌트 | TC-P-01 (9개 레슨 hint 요청 통과) / TC-P-08 (최대 2개, koreanHelp=false면 ko 없음) / **TC-011-04 (API 실패 시 대체 힌트의 한국어 뜻)** / EX:roleplay (힌트 수 증가, 실패 시 targetExpressions) | 정상·경계·오류 | 자동 | **TC-011-04 실패**, 나머지 통과 | **ISS-007** |
| REQ-012 대화 후 피드백 | TC-P-05 (지어낸 인용 제거·교정 ≤3·result는 조건 개수로 계산) / TC-P-06 (4개=성공, 2개=다시 도전) / TC-P-07 (교정 0개+대안 없음 → 502) / **TC-P-04 ×9 (12턴 대화 피드백)** / EX:feedback / M-08 | 정상·경계·오류 | 자동+수동 | **TC-P-04 9건 실패**, 나머지 통과 / 수동 환경 대기 | **ISS-006** |
| REQ-013 복습 카드 생성 | TC-013-01 (교정 2 → 2장, 내일·출처·생성일) / TC-013-02 (대소문자·부호만 다르면 1장) / TC-013-03 (다시 해 보기 문장만 후보) / TC-013-04 (삭제) / EX:done, EX:review | 정상·경계·오류 | 자동 | 통과 | — |
| REQ-014 간격 반복 | TC-014-01 (1→3→7→14→30→30) / TC-014-02 (80 성공·79 실패→내일) / TC-014-03 (연말·윤년) / TC-014-04 (DB 통합: 3장 due·성공/실패 날짜) / EX:srs-routine-diagnosis, EX:review | 정상·경계·오류 | 자동 | 통과 | — |
| REQ-015 학습 기록·진도 | TC-015-01 (완료 수·연속일·누적) / TC-015-02 (어제까지 유지, 끊김 0) / EX:progress | 정상·경계 | 자동 | 통과 | — |
| REQ-016 설정 | TC-016-01 (음성·자막·입력 방식 재오픈 후 유지) / TC-016-02 / EX:settings (미리 듣기·저장) / M-03 (실기기 음성 목록) | 정상·경계 | 자동+수동 | 자동 통과 / 수동 환경 대기 | — |
| REQ-017 개인정보·삭제 | TC-017-01 (모든 테이블 0행, 새 user_id, onboarded=false) / EX:onboarding (안내 후에만 권한 요청) / EX:settings (2단계 삭제 → /onboarding) / M-02, M-10, M-18 | 정상·오류 | 자동+수동 | 자동 통과 / 수동 환경 대기 | — |
| REQ-018 마이크·인식 불가 | EX:services-speech (5초 무음·60초·오류 5종 매핑) / EX:roleplay·shadow (권한 거부 → S15·텍스트로 계속) / M-14 | 정상·경계·오류 | 자동+수동 | 자동 통과 / 수동 환경 대기 | — |
| REQ-019 AI 오류·한도 | TC-019-05 (실패→다시 시도: 자막 보존, 발화 중복 없음) / TC-019-06 (QUOTA 문구 PRD 원문, 다시 시도 없음) / TC-019-07 (오프라인 → "인터넷 연결 필요", 시작 안 됨) / TC-P-11 (429 분/일 구분·Retry-After) / EX:tutorApi, EX:gemini / M-15 | 정상·오류 | 자동+수동 | 자동 통과 / 수동 환경 대기 | — |
| NFR-01 플랫폼 | iOS: M-01 (iPhone·iPad 설치·레슨 1개) / Android 2종: **범위 제외** (ISS-001) | — | 수동 | 환경 대기 (Xcode 없음) | — |
| NFR-02 레이아웃 | EX:ui (599/600 전환), EX:home·feedback 태블릿 2칸 / M-11, M-12 / 48dp(Android): **범위 제외** | 경계 | 자동+수동 | 자동 통과 / 수동 환경 대기 | — |
| NFR-03 응답 지연 | TC-N03-01 (중간값·p90 계산) / EX:roleplay (3초 "생각 중") / M-05~M-08 | 정상·경계 | 자동+수동 | 자동 통과 / 수동 환경 대기 | — |
| NFR-04 비용·키 | §6 보안 점검 SEC-01~06 / M-16 / 청구액 0원 확인(한 달 사용): 환경 대기 | 오류 | 자동+수동 | 자동 통과 / 수동 환경 대기 | — |
| NFR-05 개인정보 | TC-P-12 (어떤 경로에서도 로그·console에 사용자 문장 없음) / TC-P-13 (예외 메시지 응답 미노출) / TC-017-01 / EX:router (audio·recordingUri 필드 400) / M-10, M-17 | 정상·오류 | 자동+수동 | 자동 통과 / 수동 환경 대기 | — |
| NFR-06 콘텐츠·모델 교체 | TC-N06-01 (scenario 페이로드 = §6 필드만) / TC-N06-02 (데이터만 추가한 레슨이 검증·로드 통과) | 정상 | 자동 | 통과 | — |
| NFR-07 한국어·접근성 | EX:ui (판정 배지 색+글자) / TC-019-06 (한국어 문구) | 정상 | 자동 | 통과 | — |
| NFR-08 네트워크 | TC-019-07 / EX:tutorApi (오프라인이면 요청 안 함) / M-13 (비행기 모드) | 오류 | 자동+수동 | 자동 통과 / 수동 환경 대기 | — |
| NFR-09 상용화 대비 | TC-017-01 (user_id 자리 존재·재생성) — 인터페이스 적합성은 reviewer 설계 검토 대상 | 정상 | 자동 | 통과 | — |

**TASK 완료 기준 재확인** (30-design §10.3): 자동 완료 기준이 있는 TASK(001·002·005~019·023·025~028·030~045)는 developer 테스트를 다시 실행해 모두 통과를 확인했다. TASK-038(maxTurns 도달 시 종료 → 피드백)은 화면 전환까지는 통과하지만, 이어지는 피드백 요청이 계약 위반이다(ISS-006). TASK-003·020·021·022·024·029·037·046·047의 수동 부분은 환경 대기다. TASK-004는 범위 제외다.

## 4. 자동 테스트 실행 기록
```
# 환경: Intel Mac, Node v26.15.1 (~/.local/bin), 2026-12-24

$ cd app && npx jest                                   # 기존 242건 + tester 43건
Test Suites: 1 failed, 25 passed, 26 total
Tests:       2 failed, 283 passed, 285 total
  ✕ TC-008-05 최대 12턴을 채운 대화의 피드백 요청 history가 계약 상한(24) 이내여야 한다
      Expected: <= 24   Received: 25
  ✕ TC-011-04 힌트 API 실패 시 BEG 레벨에서도 대체 힌트에 한국어 뜻이 있어야 한다
      Expected: >= 2    Received: 0     (BEG-DAY-01 targetExpressions[].ko 0개)
# tester 파일을 빼면 기존 242건은 developer 보고대로 전부 통과 (재실행으로 확인)

$ cd app && npx tsc --noEmit                           → exit 0 (tester 테스트 파일 포함)
$ cd app && npm run validate:content                   → 콘텐츠 검증 통과: 레슨 9개, diagnosis.json, routine.json

$ cd proxy && npx vitest run                           # 기존 42건 + tester 29건
 Test Files  1 failed | 4 passed (5)
      Tests  9 failed | 62 passed (71)
  × TC-P-04 {BEG-BIZ-01, BEG-DAY-01, BEG-TRV-01, INT-BIZ-01, INT-DAY-01, INT-TRV-01, ADV-BIZ-01, ADV-DAY-01, ADV-TRV-01}
      expected { status: 200 }  received { status: 400, code: "INVALID_REQUEST" }   (history 25줄)
# 기존 42건은 전부 통과

$ cd proxy && npx tsc --noEmit                         → exit 0

$ cd app && CI=1 npx expo export --platform ios --output-dir <scratchpad>/ios-export2
› ios bundles (1): _expo/static/js/ios/entry-6d1c4c9c….hbc (3.6MB)   → exit 0

$ cd proxy && npx wrangler deploy --dry-run --outdir <scratchpad>/wr2   → exit 0 ("--dry-run: exiting now.")

$ cd proxy && npm run eval:live
"GEMINI_API_KEY 가 없습니다 (proxy/.dev.vars). 실행하지 않습니다."   → 환경 대기 (실키 필요)
```
- 실행하지 않은 것: `npx expo run:ios --device`(Xcode 없음), `wrangler dev`·배포·health(Gemini 키·Cloudflare 계정 없음). 모두 §5 환경 대기다.

## 5. 수동 테스트 체크리스트 (사람 수행)
상세 방법은 `app/tests/manual/device-checklist.md`(iOS만)에 있다. 결과는 다음 반복 tester가 이 표에 기록한다. **상태는 모두 "환경 대기"** (Xcode·실기기·Gemini 키·Cloudflare 계정 준비 전).

| # | 항목 | 관련 | 기대 | iPhone | iPad | 상태 |
|---|------|------|------|--------|------|------|
| M-01 | 설치·실행 (`expo run:ios --device`) | NFR-01, TASK-003 | S01 표시, 기기·iOS 버전 기록 | [ ] | [ ] | 환경 대기 |
| M-02 | 개인정보 안내 → 권한 팝업 순서 | REQ-017 | 안내 문구 뒤에만 권한 팝업 | [ ] | [ ] | 환경 대기 |
| M-03 | 진단 → 레벨 → 홈 9칸, 설정 음성 목록·미리 듣기 | REQ-001·002·003·016 | 기기 영어 음성 나열, 선택이 모든 재생에 적용 | [ ] | [ ] | 환경 대기 |
| M-04 | 레슨 1개 전 과정 (S1·S2) | REQ-004~013 | 루틴→듣기→따라 하기→대화→피드백→마무리 끊김 없음 | [ ] | [ ] | 환경 대기 |
| M-05 | TTS 탭 → 소리 ≤1초 (5회) | REQ-005, NFR-03, TASK-020 | ≤1초 | [ ] | [ ] | 환경 대기 |
| M-06 | 따라 하기 비교 결과 ≤2초 | REQ-006, TASK-037 | ≤2초 | [ ] | [ ] | 환경 대기 |
| M-07 | 대화 10턴 지연 (`[dev] median/p90`) | NFR-03, TASK-046 | 중간값 ≤3초, p90 ≤5초 | [ ] | [ ] | 환경 대기 |
| M-08 | 피드백 ≤10초, 진행 표시 | REQ-012, NFR-03 | ≤10초 | [ ] | [ ] | 환경 대기 |
| M-09 | 내 목소리 듣기 | REQ-006, TASK-022 | 방금 녹음 재생 | [ ] | [ ] | 환경 대기 |
| M-10 | 레슨 이탈 후 녹음 파일 0개 | NFR-05b, TASK-022 | `Library/Caches/recordings` 0개 | [ ] | [ ] | 환경 대기 |
| M-11 | 세로/가로 회전, 대화 중 회전 | NFR-02 | 레이아웃 전환, 자막·상태 유지 | [ ] | [ ] | 환경 대기 |
| M-12 | iPad 2칸 (가로·세로·Split View) | NFR-02 | 600pt 이상 2칸 | — | [ ] | 환경 대기 |
| M-13 | 비행기 모드: 홈·듣기·따라 하기·복습·대화 시작 | NFR-08, REQ-019 | 대화 시작 비활성 + "인터넷 연결 필요" | [ ] | [ ] | 환경 대기 |
| M-14 | 마이크 권한 거부 → 따라 하기·대화 | REQ-018 | S15, 설정 열기·텍스트로 계속 | [ ] | [ ] | 환경 대기 |
| M-15 | 무료 한도 초과 (가능 시) | REQ-019 | 한도 문구, 따라 하기·복습 계속 | [ ] | [ ] | 환경 대기 |
| M-16 | 배포 번들 키 검사 (실제 `.env` 넣은 빌드) | NFR-04 | `AIza` 0건 | [ ] | | 환경 대기 |
| M-17 | 요청 본문에 오디오 없음 (Proxyman 등) | NFR-05a | JSON에 텍스트만 | [ ] | [ ] | 환경 대기 |
| M-18 | 설정 › 모두 삭제 → S01 | REQ-017 | 진도·카드 0 | [ ] | [ ] | 환경 대기 |
| M-19 | 7일 재설치 후 데이터 유지 | NFR-01 | 유지 여부 기록 | [ ] | [ ] | 환경 대기 |
| M-20 | **(ISS-006 재현)** 실키로 12턴을 다 채운 뒤 피드백 | REQ-008·012 | 피드백 표시 (현재 코드로는 "요청에 문제가 있어요" 예상) | [ ] | [ ] | 환경 대기 |
| M-21 | `wrangler dev` 실키 호출 1회 + `npm run eval:live` (recast·영어만·길이) | TASK-024·029, REQ-010 | 5개 대화 점검 통과 | [ ] | | 환경 대기 |
| M-22 | 배포 URL `/v1/health` 200 | TASK-029 | 200 `{"ok":true}` | [ ] | | 환경 대기 |
| — | ~~Android 폰·태블릿 설치·레이아웃~~ | NFR-01·02 | 범위 제외 (ISS-001) | — | — | 범위 제외 |

## 6. 보안 점검 (API 키 검색 결과)
| # | 대상 | 방법 | 결과 |
|---|------|------|------|
| SEC-01 | git 추적 파일 전체 | `git ls-files -z \| xargs -0 grep -nE 'AIza[0-9A-Za-z_-]{35}\|sk-ant-\|sk-[A-Za-z0-9]{20,}\|ghp_…\|AKIA…\|BEGIN PRIVATE KEY'` | 키 0건. (`GEMINI_API_KEY =` 문자열 일치 2건은 40-dev-report 본문의 설명 문장으로 키 값 아님) |
| SEC-02 | 작업 폴더 전체 (node_modules·.git·ios·android 제외) | `grep -rnE 'AIza[0-9A-Za-z_-]{20,}\|sk-ant-'` | 0건 |
| SEC-03 | 비밀 파일 | `ls proxy/.dev.vars app/.env`, `git check-ignore -v` | 두 파일 없음. 둘 다 .gitignore 대상, 추적되는 것은 빈 값의 `.example` 2개뿐. `app/ios`·`app/android`도 무시 대상 |
| SEC-04 | 앱 코드 | `grep -rn 'GEMINI\|generativelanguage\|x-goog-api-key' app/src app/content app/app.json` | 0건. 앱은 프록시만 호출한다 |
| SEC-05 | iOS 앱 번들 (tester가 다시 생성) | `strings entry-….hbc \| grep -cE 'AIza[0-9A-Za-z_-]{35}'` / `GEMINI_API_KEY` / `generativelanguage` | 0 / 0 / 0 |
| SEC-06 | Worker 번들 (`wrangler deploy --dry-run`) | `grep -cE 'AIza…' index.js`, 테스트 토큰 문자열 | 0 / 0. `wrangler.toml`에는 모델 ID vars만 있고 secret 없음, observability off |
- 참고: `APP_TOKEN`은 ADR-006에 따라 비밀이 아닌 앱 식별 토큰이라 앱 번들에 들어간다(설계상 감수). 실제 값이 들어간 빌드는 M-16에서 다시 확인한다.

## 7. 등록한 결함 (ISS)
| ISS | 심각도 | 제목 | 재현 절차 | 기대 / 실제 |
|-----|-------|------|----------|------------|
| ISS-006 (신규) | S2 | 최대 12턴을 채운 대화의 피드백 요청이 프록시에서 400으로 거부됨 (이력 25줄 > 상한 24) | ① `cd proxy && npx vitest run tests/tester-contract.test.ts -t "TC-P-04"` ② `cd app && npx jest tests/component/tester-iter01.test.tsx -t "TC-008-05"` ③ 앱 흐름: 역할극에서 12턴을 끝까지 진행 → 자동으로 S09 피드백 → `FeedbackScreen`이 `conv.lines` 전체(시작 대사 1 + user 12 + ai 12 = 25)를 `/v1/feedback`에 보냄 → `proxy/src/validate.ts` `MAX_HISTORY = 24`에 걸림 | 기대: REQ-008 "최대 12턴"으로 끝난 대화도 REQ-012대로 피드백이 표시되고 레슨이 완료된다. / 실제: `400 {"error":{"code":"INVALID_REQUEST","retryable":false}}`. 화면에는 "요청에 문제가 있어요"만 나오고, 다시 시도해도 같은 결과다. 피드백·교정 저장, `markCompleted`, 복습 카드 생성(교정 출처)이 모두 일어나지 않는다. 레슨 9개 모두 재현된다. 원인: 30-design §6 "history 24개(12턴×2)"가 시작 대사 1줄을 세지 않았다(설계 계약 오류). 같은 경로로 PAYLOAD_TOO_LARGE → `end("error")` → 피드백도 같은 이력을 다시 보낸다. |
| ISS-007 (신규) | S3 | 레슨 `targetExpressions`에 한국어 뜻이 없어서 힌트 대체 경로에서 초급·중급 한국어 뜻이 나오지 않음 | `cd app && npx jest tests/component/tester-iter01.test.tsx -t "TC-011-04"`: BEG-DAY-01, 힌트 API `UPSTREAM_TIMEOUT` → 대체 힌트 표시 → 레슨 데이터의 `targetExpressions[].ko`가 0/5개 (레슨 9개 모두 0/5) | 기대: REQ-011 "(초급·중급이면) 한국어 뜻이 표시". 30-design §6 "hint 실패 시 targetExpressions 중 2개를 오프라인 대체로". / 실제: 대체 힌트가 영어만 나온다. 정상 경로(LLM 힌트)는 LLM이 만든 `ko`가 나오므로 영향 없음. 20-prd §4.1과 21-lessons에도 목표 표현의 한국어 뜻이 없어서 콘텐츠 보완(planner)이나 PRD 범위 조정이 필요하다. |
| ISS-003 (기존, 재발 +1) | S3 | 따라 하기 동치("아무 이름/도시명/iced=ice") aliases로 표현 불가 | `-t "TC-006-09"`: "I'm Jihoon from the marketing team." 목표 문장을 "I'm Minsu from …"로 말하면 100% 미만이고, `normalizeTokens("ice latte") ≠ normalizeTokens("iced latte")` | 근거 보강만 함. 추가 관찰: ADV-BIZ-01 "upfront"를 STT가 "up front"로 내면 불일치하는 것도 같은 유형이다 [가정: 실기기 STT 출력 미확인] |

**관찰 (결함 아님, reviewer 참고)**
- 일치율 계산은 목표 단어 기준이라, 목표 문장 뒤에 아무 단어나 덧붙여도 100%가 된다(`extra`는 표시만 함). PRD §5.3 정의(단어 일치율)와는 모순되지 않는다.
- 피드백 오류 화면은 `retryable=false`(INVALID_REQUEST 등)여도 "다시 시도" 버튼을 보여 준다. ISS-006과 함께 보면 된다.
- 이 테스트를 하는 동안 다른 작업자가 `loop/iter-01/20-prd.md`·`30-design.md`를 r2(Android 제외 반영)로 고쳤다(git diff에 보임). tester는 이 두 파일을 수정하지 않았다. 바뀐 내용은 Android 제외뿐이고, ISS-006의 근거인 §6 "history 24개"는 그대로다.

## 8. ACCEPTANCE 자체 점검
- [x] scope의 모든 REQ에 TC 존재 — REQ-001~019, NFR-01~09 모두 §3에 있다(정상·경계·오류 중 해당하는 것. NFR-01은 iOS 수동만, Android는 범위 제외)
- [x] 자동 테스트 실행 명령과 결과 — §4 (실제 출력)
- [x] 수동 테스트 체크리스트 — §5 (22개, 모두 환경 대기)
- [x] 모든 실패에 ISS-ID — 실패 11건 = ISS-006(10건) + ISS-007(1건)
- [x] 판정 명시 — §1 리뷰 진행 (S2 1건 미해결 명시)
- [x] frontmatter 완성, status: ready
