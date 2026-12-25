# 루프 상태판 (STATUS)

> 모든 에이전트는 작업 전 이 파일을 먼저 읽고, 작업 후 "다음 차례"와 "이력"을 갱신한다.

## 현재
| 항목 | 값 |
|------|----|
| 반복 (iteration) | 02 |
| 현재 단계 | 게이트 B 대기 (iter-02 — 7단계 판정 완료, 종료 조건 5개 중 2개 충족) |
| **다음 차례** | **사람 (게이트 B)** · 입력: iter-02/70-iteration-summary.md §5 (선택지·추천) · `/gate`로 기록 |
| 게이트 A (PRD 승인) | 승인 (2026-12-24, 기본값 D1~D3, D4 미정) — iter-02는 새 REQ 없음, 재통과 불필요 |
| 게이트 B (반복 종료) | iter-01: 진행 승인 (2026-12-24, 선택지 1, S2 ISS-006·011 이월 승인) / iter-02: **대기 중** (추천: 선택지 1 — S2 ISS-011 이월 승인 + iter-03 [3] 설계) |

## 이번 반복 범위 (scope) — iter-02
> 출처: iter-01/70-iteration-summary.md §4 (게이트 B 선택지 1 승인, 2026-12-24)

### REQ
- 새 REQ 없음. REQ-001~019·NFR-01~09는 iter-01 구현을 유지하고 회귀 검증한다.
- 범위 밖: REQ-020~027, -02 레슨 9개 (20-prd §8)

### ISS 21건 (결정·되돌릴 단계·담당은 iter-01/70 §3)
| 우선순위 | 건수 | ISS |
|---------|-----|-----|
| P0 (S2) | 2 | ISS-006, ISS-011 |
| P1 (S3) | 10 | ISS-003, 007, 008, 009, 010, 012, 013, 014, 015, 016 |
| P2 (S4) | 9 | ISS-002, 004, 005, 017, 018, 019, 020, 021, 024 |
- scope 밖(보류 2건): ISS-022(새 기능, MVP 밖), ISS-023(실기기 M-06 측정 뒤 재판정)

### 설계 동기화
- 40-dev-report §4 설계 변경 제안 2~7항 (70 §3.1): 2 vitest 플러그인 표기, 3 목 경로, 4 SQLite 목 `node:sqlite`, 5 마이그레이션 TS 문자열(이상 사후 승인), 6 SCENE_START를 §6 프롬프트 계약에 명시(ISS-006·008과 같은 개정), 7 `correction.meaning_ko` 마이그레이션 002 여부 결정
- architect [3] 다룰 것: §6 API·프롬프트 계약(ISS-006·008·009, SCENE_START), ISS-016 시퀀스 결정, ISS-003 aliases 스키마, ISS-002·005·019 화면·정책, ISS-024 TASK(삭제/주석 결정), §3.1 동기화

### 이월 항목 (환경 대기)
- TASK-003·020·021·022·024·029·037·046·047의 실기기·실키 수동 기록
- 50-test-report §5 수동 22항목(M-01~M-22), 실기기 확인 필요 ISS 6건(011·012·014·015·020·023)
- 사람이 환경(Xcode 26.4+·CocoaPods·Apple 계정, Cloudflare·`wrangler login`, Gemini 키)을 준비하는 대로 수행. 준비가 늦으면 이 부분만 iter-03으로 넘긴다.

### 목표
1. S2 = 0 (ISS-006 자동 테스트로 해결, ISS-011 코드 수정 + 실기기 확인)
2. 자동 테스트 통과율 100% (TC-P-04·TC-008-05·TC-011-04 포함)
3. 12턴 대화 → 피드백 → 마무리 → 복습 카드 경로가 끝까지 이어짐 (S1·S2 성공 기준 경로)
4. 환경이 준비되면 TASK 100%와 수동 22항목 기록 → iter-02 게이트 B에서 종료 조건 모두 충족

### 설계 전제·미정
- 대상 플랫폼: iOS(iPhone·iPad)만 (ISS-001 해결, Android 개발 중단)
- D4(기기 OS 버전) 미정 → ADR-002 [가정] 유지, 사람이 알려 주면 재확인
- 사람 답변 대기: ISS-022·023 보류 동의 여부, 환경 준비 일정 (답변 전까지 70 제안대로 유지)

## 병행 작업
| 담당 | 작업 | 산출물 | 상태 |
|------|------|-------|------|
| planner | 콘텐츠 보완: ISS-007(레슨 9개 `targetExpressions[].ko`), ISS-004(BEG-DAY-01·BEG-TRV-01·ADV-BIZ-01 closingPrompt 원문), ISS-017(BEG-TRV-01·ADV-TRV-01 모범 대화 끝·화자 표기 통일), ISS-003 해당 문장 표기. **입력 준비됨: iter-02/30-design.md §5.5(파일 형식·closingPrompt 기준)·§7.2(시점).** 표 형식을 스크립트가 읽으므로 그대로 지킨다 | loop/iter-02/21-lessons-patch.md | 완료 (ready, 2026-12-25) — TASK-060 전제 충족, JSON 반영은 developer |

## 단계 진행 — iter-02
| 단계 | 담당 | 산출물 | 상태 |
|------|------|-------|------|
| 3 설계 | architect | iter-02/30-design.md | 완료 (ready, TASK 21개: 048~068) |
| 4 개발 | developer | iter-02/40-dev-report.md | 완료 (ready, TASK 완료 19 / 부분 2) |
| 5 테스트 | tester | iter-02/50-test-report.md | 완료 (ready, 판정: 리뷰 진행) |
| 6 리뷰 | reviewer | iter-02/60-review.md | 완료 (ready, 신규 ISS 9건: S3 4·S4 5) |
| 7 판정 | orchestrator | iter-02/70-iteration-summary.md | 완료 (ready, 종료 조건 미충족 → 게이트 B 대기) |

> iter-01 결과 요약: 1 리서치·2 기획·3 설계(r2)·4 개발(부분: 완료 37/부분 8/미완료 2)·5 테스트(자동 345/356)·6 리뷰(ISS-008~023)·7 판정 완료 — 종료 조건 5개 중 2개 충족, 게이트 B 선택지 1(이월 승인)로 iter-02 진행. 산출물 loop/iter-01/10~70.

## 이력 (최신이 위)
| 일시 | 에이전트 | 내용 |
|------|---------|------|
| 2026-12-25 | orchestrator | iter-02 7단계 판정 완료 (70-iteration-summary.md, status: ready). 종료 조건 5개 중 2개 충족(S2 ISS-011 실기기 대기·TASK 19/21·자동 547/552) → **미충족**. 해결 확정 19건, 결정: 다음 16 / 보류 2(022·023) / 이번·기각 0. 40 §4-1·2 사후 승인. 게이트 B 추천: 이월 승인 + iter-03 [3] 설계, iter-03 테스트 전 환경 준비. 사람 판단: ISS-026 심각도, TASK-054 완료 인정. iter-03은 준비하지 않음. 다음 차례 → 사람(게이트 B) |
| 2026-12-25 | reviewer | iter-02 6단계 교차 리뷰 완료 (60-review.md, status: ready). 신규 ISS-030~038 9건(S1 0·S2 0·S3 4·S4 5), ISS-027에 근거 추가. 주요: ISS-030 "다시 말해 보기"에서 정답 노출, ISS-031 발화 0개도 레슨 완료, ISS-033 음성 인식 지원을 기기 언어로 판단(실기기 확인 필요). scope ISS 19건 해결 판정에 코드 기준 동의, S2 ISS-011은 실기기 확인 대기. 스크린샷 없음 → UX는 코드 기준. 다음 차례 → orchestrator(판정) |
| 2026-12-25 | tester | iter-02 5단계 테스트 완료 (50-test-report.md, status: ready). 판정 **리뷰 진행** (S1 없음, 실행 가능한 빌드 성공. 네이티브 빌드는 Xcode 없어 미실행). 자동 TC 552건(앱 429·프록시 123, tester 신규 85) 중 547 통과·5 실패(99.1%). scope ISS 19건 해결 확인, ISS-011·014는 실기기 대기로 진행. 신규 ISS-026·027(S3), ISS-028·029(S4), ISS-025 재발 +1. 키 검색 0건. 수동 31항목 환경 대기. 다음 차례 → reviewer |
| 2026-12-25 | developer | iter-02 4단계 개발 완료 (40-dev-report.md, status: ready). TASK 21개 중 완료 19 / 부분 2(054 중간 상태 기준 미확인, 068 실기기·실키 점검 환경 대기). 앱 382/382·프록시 85/85 통과, 타입·콘텐츠 검증·iOS JS 번들 성공. ISS 19건 해결, ISS-011·014는 실기기 확인 대기로 진행. 설계 목록 밖 테스트 기대값 1건 변경(40 §4-1, 승인 필요). 다음 차례 → tester |
| 2026-12-25 | planner | iter-02 병행 작업 완료 (21-lessons-patch.md, status: ready). A 목표 표현 뜻 45행(ISS-007), B closingPrompt 3행(ISS-004), C 모범 대화 9개 레슨 66줄(ISS-017: 사용자 화자 `You`로 통일, BEG-TRV-01·ADV-TRV-01은 내용 수정), D 동치 3행(ISS-003). JSON 반영 전이라 ISS 상태는 유지. 다음 차례는 developer 그대로 |
| 2026-12-25 | architect | iter-02 3단계 설계 완료 (30-design.md, status: ready). ISS 21건·동기화 2~7항 전부 매핑, 신규 ADR-010~016, TASK 21개(048~068). 주요 결정: 이력 상한 25와 10턴 마무리 유도(ISS-006·008), 인식 즉시 자동 전송+1.5초 고치기 창(ISS-016, PRD 변경 없음), 연속 인식·재생 종료 보장(ISS-014), 와일드카드 비교(ISS-003). 신규 ISS-025(캐시 없는 환경의 테스트 시간 초과, 범위 편입은 orchestrator 결정). 제품 코드 변경 없음. 다음 차례 → developer, planner는 §5.5 형식으로 병행 |
| 2026-12-24 | orchestrator | "시작" 모드: iter-02 준비. loop/iter-02/screens/ 생성, scope = 70 §4 (새 REQ 없음, ISS 21건: P0 2·P1 10·P2 9, 설계 동기화 §3.1 2~7항, 환경 대기 이월). BACKLOG 배정 반복 02 확인(21건 일치), S2 이월 상태 "승인됨"으로 표기. 다음 차례 → architect, 병행 planner(21-lessons-patch.md) |
| 2026-12-24 | 사람 | 게이트 B: 선택지 1 승인 — S2 ISS-006·011 및 환경 대기 항목 iter-02 이월, iter-02는 [3] 설계부터 |
| 2026-12-24 | orchestrator | 7단계 판정 완료 (70-iteration-summary.md, status: ready). 종료 조건 5개 중 2개만 충족(S2 2건·TASK 80.4%·자동 96.9%) → **미충족**. ISS 결정: 이번 1(ISS-001 해결) / 다음 20 / 보류 2(022·023) / 기각 0, 신규 ISS-024(ISS-001 코드 정리 분리). S2 ISS-006·011 → iter-02 P0 이월 권고. 40-dev-report §4 2~7항은 iter-02 [3]에서 반영. 게이트 B 추천: 이월 승인 + iter-02 [3] 설계 시작. 다음 차례 → 사람(게이트 B) |
| 2026-12-24 | reviewer | 6단계 교차 리뷰 완료 (60-review.md, status: ready). 코드·UX(스크린샷 없음 → 코드 기준)·콘텐츠·요구사항 4관점. 신규 ISS-008~023 16건(S2 1: ISS-011 폰 역할극 키보드·스크롤 / S3 8 / S4 7), 실기기 확인 필요 6건. 주요: ISS-008 마무리 유도가 마지막 응답에만 있어 C4 달성 불가, ISS-009 피드백 프롬프트에 목표 표현 누락. 보안 결함 0건. 열린 S2 = ISS-006·011 → 반복 종료 조건 미충족. Android 범위 제외(ISS-001). 다음 차례 → orchestrator(판정) |
| 2026-12-24 | tester | 5단계 테스트 완료 (50-test-report.md, status: ready). 판정 **리뷰 진행** (빌드 실패·S1 없음). 자동 TC 356건(앱 285·프록시 71, tester 신규 72) 중 345 통과·11 실패(96.9%). 신규 ISS-006(S2, 12턴 대화 피드백 400 — 이력 25 > 상한 24), ISS-007(S3, targetExpressions 한국어 뜻 없음), ISS-003 재발 +1. 키 검색·번들 검사 0건. 실기기·실키 수동 22항목 환경 대기, Android 범위 제외. S2가 열려 있어 반복 종료 조건 미충족. 다음 차례 → reviewer |
| 2026-12-24 | developer | 4단계 개발 부분 완료 (40-dev-report.md, status: ready). TASK 완료 37 / 부분 8(020·021·022·024·029·037·046·047, 실기기·실키 수동 기록 대기) / 미완료 2(003 Xcode 대기, 004 Android 제외로 중단). 앱 jest 242건·tsc·콘텐츠 검증, 프록시 vitest 42건·tsc 모두 통과. ISS-002~005 등록. 다음 차례 → tester |
| 2026-12-24 | 사람 | 요구사항 변경: Android 제외, iOS(iPhone·iPad)만 → ISS-001. 개발 중인 developer에게 Android 작업 중단 통보. PRD·설계 반영은 개발 후 planner·architect가 처리 |
| 2026-12-24 | 사람 | 30-design §11 결정: Q1 안 A(MVP 19개 전부) 유지. 개발 지금 시작, 실기기 환경(Q3)은 사람이 병행 준비 |
| 2026-12-24 | planner | 병행 작업 완료: 21-lessons.md (MVP 레슨 8개, 확인 필요 [가정] 4건) |
| 2026-12-24 | architect | 3단계 설계 완료 (30-design.md, status: ready). ADR 9개(RN+Expo SDK 58 dev build / 최소 OS [가정] / SQLite+zustand / Gemini 무료+어댑터 / 기기 STT·TTS 턴제 / Cloudflare Workers 무상태 프록시 / 번들 JSON 콘텐츠 / 단어 비교 / 반응형), TASK 47개. 사람 확인: 안 A/B(Q1), D4 OS(Q2), Xcode·Android Studio·Cloudflare 준비(Q3, 현재 미설치), 모델 ID(Q4). 다음 차례 → developer |
| 2026-12-24 | orchestrator | "범위" 모드: iter-01 scope = MVP REQ-001~019 + NFR-01~09 확정(분할 안 함, 대안 안 B 제시). 병행 작업 planner 21-lessons.md 표시. 다음 차례 → architect |
| 2026-12-24 | 사람 | 게이트 A 승인: PRD 기본값대로 (D1·D2 감수, D3 병행 작성, D4 미정) |
| 2026-12-24 | planner | 2단계 기획 완료 (20-prd.md, status: ready). REQ 27개(MVP 19 / 이후 8), 9칸×2 레슨 18개, 샘플 INT-TRV-01. 게이트 A 확인: 결정 4건(D1~D4) + [가정] 16건 (§10) |
| 2026-12-24 | researcher | 1단계 리서치 완료 (10-research.md, status: ready, 열린 질문 10개). 무료+음성 우선은 기기 내장 STT/TTS + Gemini 무료 LLM 턴제 대화 권장 |
| 2026-12-24 | 사람 | 게이트: brief 확정 (기기 4종 / 음성 우선 / 무료만) |
| 2026-12-24 | 설정 | Claude Code 단독 구성으로 재편 (.claude/agents 7개, /next·/gate 명령) |
| 2026-12-24 | 설정 | 프레임워크 문서와 템플릿 생성 |
