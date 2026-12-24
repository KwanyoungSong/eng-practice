---
doc_id: iter-01/40-dev-report
stage: dev
iteration: 01
author_agent: developer
inputs: [iter-01/30-design, iter-01/20-prd, iter-01/21-lessons, iter-01/10-research]
status: ready            # draft | ready | approved | rejected | blocked
next_agent: tester
issues_closed: []
issues_opened: [ISS-002, ISS-003, ISS-004, ISS-005]
updated: 2026-12-24
---

# 40. 개발 보고서

요약: TASK 47개 중 **완료 37 / 부분 8 / 미완료 2**. 자동 검증(앱 테스트·타입·콘텐츠, 프록시 테스트·타입) 5개 명령은 모두 exit 0이다. 완료로 표시하지 않은 TASK는 모두 실기기·Xcode·Cloudflare 계정·Gemini 키가 필요한 부분 때문이다(사람 환경 준비 대기). Android 작업은 2026-12-24 결정(ISS-001)에 따라 중단했다.

- 상태 기준: **완료** = 설계 완료 기준을 자동 테스트로 모두 충족. **부분** = 코드와 자동 테스트는 끝났고, 완료 기준 중 실기기·실키 수동 기록만 남음. **미완료** = 실행 자체가 막힘.
- 개발 환경: Intel Mac, Node v26 (`~/.local/bin`). Xcode, Android Studio, adb, Gemini 키, Cloudflare 계정 모두 없음. 전역 설치(-g)는 하지 않았고, git 커밋·푸시도 하지 않았다.

## 1. TASK 진행
경로 기준: `app/` = /Users/song-kwan-young/aiproject/eng-practice/app, `proxy/` = …/proxy

| TASK ID | 상태 (완료/부분/미완료) | 변경 파일 | 테스트 | 비고 |
|---------|----------------------|----------|-------|------|
| TASK-001 | 완료 | `app/`(create-expo-app → package.json·tsconfig·app.json 재작성, App.tsx·index.ts 삭제), `proxy/`, `.gitignore`(+.dev.vars, app/.env, app/ios, app/android, .expo, .wrangler), `app/.env.example`, `proxy/.dev.vars.example` | 앱·프록시 테스트 exit 0, `git check-ignore`로 proxy/.dev.vars·app/.env·app/ios 무시 확인, .example 2개는 추적 대상 | 실제 키 파일은 만들지 않음 |
| TASK-002 | 완료 | `app/app.json` | `npx expo prebuild --clean --no-install` 성공. Info.plist: NSMicrophoneUsageDescription·NSSpeechRecognitionUsageDescription·UIRequiresFullScreen=false. Podfile.properties: ios.deploymentTarget 16.4. bundle id dev.personal.engpractice | AndroidManifest RECORD_AUDIO와 minSdk 24 설정은 이미 들어가 있어 그대로 둠 (Android 제외, 삭제하지 않음) |
| TASK-003 | 미완료 | `app/README.md` (Personal Team 설치·7일 재설치 절차) | — | **사람 환경 준비 대기**: Xcode 26.4+·CocoaPods·Apple 계정 로그인 필요. `npx expo run:ios --device` 미실행. 대신 `npx expo export --platform ios`로 JS 번들(3.6MB hbc) 생성 성공 |
| TASK-004 | 미완료 | — | — | **Android 제외로 중단** (ISS-001). 기존 Android 설정(app.json android 블록, minSdk·compileSdk·targetSdk)은 남겨 둠 |
| TASK-005 | 완료 | `app/tests/setup.ts`, `app/tests/mocks/{expo-speech,expo-speech-recognition,expo-sqlite,expo-file-system}.ts`, `app/tests/helpers/*`, `proxy/vitest.config.ts` | 각 목을 쓰는 테스트 통과 (services-speech, data, ...) | 목 경로가 설계(`tests/__mocks__`)와 다름 → §4-3. SQLite 목은 Node 내장 `node:sqlite` 사용 [가정] |
| TASK-006 | 완료 | `app/src/content/{schema,validate,source}.ts`, `app/scripts/validate-content.ts` | content-schema 24건 (규칙별 실패 픽스처 ≥10) | |
| TASK-007 | 완료 | `app/content/lessons/INT-TRV-01.json`, `app/scripts/{lesson-md,build-lessons}.ts` | content-source-match (문장 수·openingLine 원문 대조) | PRD §5를 파싱해 생성 |
| TASK-008 | 완료 | `app/content/lessons/{BEG-BIZ-01,BEG-DAY-01,BEG-TRV-01,INT-BIZ-01}.json` | validate 통과, 원문과 문장 수 일치 테스트 | closingPrompt [가정] 2건 → §5 |
| TASK-009 | 완료 | `app/content/lessons/{INT-DAY-01,ADV-BIZ-01,ADV-DAY-01,ADV-TRV-01}.json`, `index.json`, `app/src/content/bundle.generated.ts` | validate 통과 (9칸 각 ≥1) | ADV-BIZ-01 closingPrompt [가정] |
| TASK-010 | 완료 | `app/content/{diagnosis,routine}.json` | content-routine (레벨별 합 15분) | 진단 문항 한국어 번역은 개발자 작성 [가정] |
| TASK-011 | 완료 | `app/src/lib/compare/normalize.ts` | compare 32건 중 normalize ≥15 ("512"="five twelve", isn't=is not 등) | |
| TASK-012 | 완료 | `app/src/lib/compare/align.ts` | compare: 100·0·경계 80/79/60/59, 50단어 < 50ms | 동점이면 일치가 많은 정렬을 고름 |
| TASK-013 | 완료 | `app/src/lib/{srs,date}.ts` | srs-routine-diagnosis (1→3→7→14→30→30, 실패 시 내일, 월말·연말) | |
| TASK-014 | 완료 | `app/src/lib/routine.ts`, `app/src/lib/lessonFlow.ts` | 레벨 3 × 복습 유무 2 = 6케이스 | |
| TASK-015 | 완료 | `app/src/lib/diagnosis.ts` | 64개 조합 전부 레벨 1개, 대표 6케이스 | |
| TASK-016 | 완료 | `app/src/data/{db.ts,migrations/001_init.ts}`, `repos/settings.ts`, `repos/index.ts` | data: 첫 실행 기본값, 재오픈 유지, 마이그레이션 2회 무해 | 마이그레이션은 TS 문자열 [가정] |
| TASK-017 | 완료 | `app/src/data/repos/progress.ts` | 최고 점수 규칙, 연속일 (오늘/어제/끊김) | |
| TASK-018 | 완료 | `app/src/data/repos/{conversation,review}.ts`, `db.ts wipeAll` | 같은 문장 2회 → 1장, 오늘 카드, wipe 후 전 테이블 0 | |
| TASK-019 | 완료 | `app/src/state/{lessonSession,conversationSession,settingsStore}.ts` | stores (허용 전이만, error→retry 시 자막 보존) | lessonSession에 백그라운드 시간 제외(pause/resume)를 추가함 (설계 §5.2의 학습 시간 규칙) |
| TASK-020 | 부분 | `app/src/services/speech.ts` (DeviceTts, playQueue) | 큐 순서, stop 시 콜백 중단, en-* 필터 | 남은 것: 실기기에서 탭→재생 ≤1초 수동 기록 (체크리스트 #5) |
| TASK-021 | 부분 | `app/src/services/speech.ts` (DeviceStt) | 5초 무음·60초 최대 타이머, 오류 5종 매핑, persist 판정 | 남은 것: 실기기 인식 1회 수동 기록. iPhone·iPad 2종만 해당 (Android 2종은 제외) |
| TASK-022 | 부분 | `app/src/services/recordings.ts`, `src/app/lesson/[id]/_layout.tsx`(이탈 시 삭제), `createServices.ts`(시작 시 삭제), `DoneScreen`(종료 시 삭제) | cleanup 시 폴더 비움 | 남은 것: 실기기에서 파일 0개 확인 (#10) |
| TASK-023 | 완료 | `proxy/src/{index,router,auth,usage,errors,validate,env}.ts` | router: 401·400(알 수 없는 필드·오디오 필드)·413·health, console 스파이로 본문이 출력되지 않음 확인 | |
| TASK-024 | 부분 | `proxy/src/providers/{llm,gemini,fake}.ts` | gemini: 정상·429 분/일·500·타임아웃·잘못된 JSON | 남은 것: **실제 키로 `wrangler dev` 1회 호출** (Gemini 키 없음, 사람 환경 준비 대기) |
| TASK-025 | 완료 | `proxy/src/prompts/*` (principles.json, turn/hint/feedback 템플릿, build.ts, schemas.ts) | prompts: 스냅숏 1개 + 레벨 수치·공통 원칙 9개·aiRules·마지막 턴 지시 | |
| TASK-026 | 완료 | `proxy/src/handlers/turn.ts` | 정상, turnIndex=maxTurns, 한글이 섞이면 1회 재시도, 오류 전파 | |
| TASK-027 | 완료 | `proxy/src/handlers/hint.ts` | 1~2개로 자르기, koreanHelp=false면 ko 생략 | |
| TASK-028 | 완료 | `proxy/src/handlers/feedback.ts` | 교정 5→3, 지어낸 original 제거, criteria 4/3/2→result, 대안 누락 시 502 | |
| TASK-029 | 부분 | `proxy/wrangler.toml`, `proxy/scripts/eval-live.ts` | `wrangler deploy --dry-run` 번들 성공 (`AIza` 0건), eval-live는 키가 없으면 exit 2 | 남은 것: **Cloudflare 계정·`wrangler login`·secret put·배포·health 200·eval-live 결과 첨부** (사람 환경 준비 대기) |
| TASK-030 | 완료 | `app/src/services/tutorApi.ts` | tutorApi 15건: 오류 코드 매핑, 오프라인이면 요청 안 함, Retry-After | |
| TASK-031 | 완료 | `app/src/components/ui.tsx`, `app/src/i18n/ko.ts` | ui: 599/600 전환, 배지 글자 | |
| TASK-032 | 완료 | `app/src/screens/OnboardingScreen.tsx`, `components/MicPermissionModal.tsx`, `src/app/_layout.tsx`(첫 실행 리다이렉트) | onboarding: 안내 문구 표시 후에만 권한 요청, 거부 시 S15 | |
| TASK-033 | 완료 | `app/src/screens/{DiagnosisScreen,LevelScreen}.tsx` | level 4건 (6문항→추천, 건너뛰기, 선택 저장) | |
| TASK-034 | 완료 | `app/src/screens/HomeScreen.tsx` | home 7건 (9조합 ≥1 카드, 완료 체크, 복습 0개면 버튼 숨김, 태블릿) | |
| TASK-035 | 완료 | `app/src/screens/LessonStartScreen.tsx`, `lib/lessonFlow.ts`, `components/useLesson.ts` | lessonStart 6건 (레벨별 분, whyKo 6개, 복습 0개면 listen부터) | |
| TASK-036 | 완료 | `app/src/screens/ListenScreen.tsx`, `components/SpeedToggle.tsx` | listen 4건 (재생 순서·강조 인덱스·0.75 전달·자막 off 시 영어 미노출·줄 탭) | |
| TASK-037 | 부분 | `app/src/screens/ShadowScreen.tsx`, `components/{WordDiff,useMicCheck}.tsx` | shadow 8건 (판정·강조 단어, 제안 문구, 최고 점수 유지, persist 미지원 시 숨김, 빈 인식, 권한 거부, 태블릿 목록) | 남은 것: 실기기 결과 ≤2초 수동 기록 (#6) |
| TASK-038 | 완료 | `app/src/screens/RoleplayScreen.tsx` | roleplay: 3턴 → utterance 7행, maxTurns 종료, 빈 인식 미전송, shouldEnd/끝내기, 3초 "생각 중" | |
| TASK-039 | 완료 | 〃 | 고친 문장 전송(input_mode=edited, stt_raw 보존), 텍스트 모드, 자막 토글·"자막 보기", 힌트 수 증가, 힌트 실패 시 targetExpressions, 태블릿 2칸, BEG sayThis | |
| TASK-040 | 완료 | 〃 | 오류 6종(5종+UNAUTHORIZED) 문구·버튼, 재시도 후 기존 자막 유지, PAYLOAD_TOO_LARGE 종료, 오프라인 시작 비활성, clarification 2연속, 권한 거부 → 텍스트로 계속 | |
| TASK-041 | 완료 | `app/src/screens/FeedbackScreen.tsx` | feedback 8건 (교정 0/1/3, ADV+off 설명 숨김·버튼, 다시 말해 보기 ≥80, 실패→재시도, 태블릿) | |
| TASK-042 | 완료 | `app/src/screens/DoneScreen.tsx`, `lib/cards.ts` | done 2건 (교정 2 + 재시도 문장 1 → 3장, 중복 제외, next=내일, 학습 시간에서 백그라운드 제외, 녹음 삭제) | |
| TASK-043 | 완료 | `app/src/screens/{ReviewScreen,ReviewCardsScreen}.tsx` | review 4건 (3장 순서, 성공 3일/실패 내일, 루틴 복귀, 삭제 확인) | |
| TASK-044 | 완료 | `app/src/screens/{ProgressScreen,ConversationDetailScreen}.tsx` | progress 4건 (완료 1건 → 칸 1/1, 연속일·누적, 최근 대화 → 상세 자막·피드백) | |
| TASK-045 | 완료 | `app/src/screens/SettingsScreen.tsx` | settings 6건 (각 설정 저장·재로드, 레벨 기본값, 미리 듣기, 데이터 안내, 모두 삭제 2단계 → /onboarding, 취소) | |
| TASK-046 | 부분 | `app/src/lib/latency.ts`, RoleplayScreen 개발 빌드 표시(`__DEV__`) | latency 2건 (median·p90, 짝 맞추기) | 남은 것: 실기기 10턴 측정값 기록 (#7) |
| TASK-047 | 부분 | `app/tests/manual/device-checklist.md` (iOS만, Android 항목은 제외 표시) | 번들 키 검사는 미리 수행: `expo export` hbc에서 `AIza` 0건, `GEMINI_API_KEY` 0건 | 남은 것: 체크리스트 수행 (사람 환경 준비 대기) |

추가로 만든 파일(라우트): `app/src/app/` 아래 `_layout.tsx`, `index`, `onboarding`, `diagnosis`, `level`, `settings`, `lesson/[id]/{_layout,index,listen,shadow,roleplay,feedback,done}`, `review/{index,cards}`, `progress/{index,conversation/[cid]}` (설계 §4 표의 전체 경로). 실기기용 서비스 조립은 `app/src/services/createServices.ts`에 있다. 라우트 스모크 테스트는 `tests/unit/routes.test.ts`(17건)이다.

## 2. 빌드·린트·단위 테스트 결과
```
$ cd app && npm test
Test Suites: 24 passed, 24 total
Tests:       242 passed, 242 total     (act()/console.error 경고 0건)

$ cd app && npm run typecheck          # tsc --noEmit
exit 0 (출력 없음)

$ cd app && npm run validate:content
콘텐츠 검증 통과: 레슨 9개, diagnosis.json, routine.json

$ cd proxy && npm test                 # vitest run (@cloudflare/vitest-plugin)
Test Files  4 passed (4)
     Tests  42 passed (42)             (스냅숏 1개)

$ cd proxy && npm run typecheck
exit 0

$ cd app && npx expo prebuild --clean --no-install       # TASK-002
성공 (ios/, android/ 생성 — .gitignore 대상)

$ cd app && CI=1 npx expo export --platform ios --output-dir <scratchpad>/ios-export
ios bundles (1): _expo/static/js/ios/entry-….hbc (3.6MB)   → strings | grep -c AIza = 0, GEMINI_API_KEY = 0

$ cd proxy && npx wrangler deploy --dry-run --outdir <scratchpad>/wr-dist
번들 성공, AIza 0건

$ cd proxy && npm run eval:live
"GEMINI_API_KEY 가 없습니다" → exit 2 (예상대로. 실키 필요)
```
- 린트: 설계에 린트 명령이 없어 따로 돌리지 않았다. 타입 검사로 대신한다.
- 네이티브 빌드(`expo run:ios`)는 Xcode가 없어 실행하지 않았다.

테스트 파일별 건수 (앱): compare 32 · content-schema 24 · srs-routine-diagnosis 22 · roleplay 22 · routes 17 · data 15 · tutorApi 15 · services-speech 12 · content-source-match 11 · feedback 8 · shadow 8 · home 7 · lessonStart 6 · settings 6 · onboarding 5 · ui 5 · stores 5 · level 4 · listen 4 · progress 4 · review 4 · content-routine 2 · done 2 · latency 2.

## 3. 실행 방법
- **시뮬레이터**: Xcode 설치 후 `cd app && npm install && npx expo run:ios`. 음성 인식은 시뮬레이터에서 제한될 수 있으므로 실기기로 확인한다.
- **실기기 (iPhone/iPad)**: `app/README.md`의 "iOS 실기기 설치" 절차를 따른다. 요약하면 개발자 모드 켜기 → `npx expo prebuild --platform ios --clean` → `npx expo run:ios --device` → Personal Team 서명 → 기기에서 개발자 앱 신뢰. **7일마다 재설치**해야 한다.
- **프록시 서버**:
  - 로컬: `cd proxy && cp .dev.vars.example .dev.vars`, 값 입력(GEMINI_API_KEY = Google AI Studio 무료 키, APP_TOKEN = 임의 문자열) → `npx wrangler dev`.
  - 배포: `npx wrangler login` → `npx wrangler secret put GEMINI_API_KEY` → `npx wrangler secret put APP_TOKEN` → `npx wrangler deploy` → `curl https://<worker>/v1/health` → `npm run eval:live`.
- **필요한 환경변수** (`app/.env.example`, `proxy/.dev.vars.example` 참조):
  - 앱 `app/.env`: `EXPO_PUBLIC_PROXY_URL`(배포 URL), `EXPO_PUBLIC_APP_TOKEN`(= 프록시 APP_TOKEN. 비밀 아님).
  - 프록시: `GEMINI_API_KEY`, `APP_TOKEN`. 둘 다 `wrangler secret` 또는 로컬 `.dev.vars`에만 두고 커밋하지 않는다.
  - 모델 ID는 `wrangler.toml` vars에 있다: `GEMINI_MODEL_TURN=gemini-flash-lite-latest`, `GEMINI_MODEL_FEEDBACK=gemini-flash-latest` [가정, 30-design Q4].
- **개발 빌드 지연 표시**: 대화 화면 하단 `[dev] n/median/p90`. `__DEV__`에서만 보이고 저장·전송하지 않는다.

## 4. 설계 변경 제안 (임의 변경 없이 제안만)
1. **Android 제외 (ISS-001, 사람 결정 2026-12-24)**. 30-design은 수정하지 않았다. architect가 다음을 반영해야 한다.
   - 영향 TASK: **TASK-004**(삭제 또는 보류), **TASK-002**(Android RECORD_AUDIO·minSdk 24 완료 기준 제거), **TASK-021**("실기기 4종" → iPhone·iPad 2종), **TASK-047**("4종 설치" → 2종, Android 항목 제거), TASK-003(유일한 실기기 경로가 됨).
   - 영향 ADR: **ADR-001**(RN+Expo 선택 근거 중 "Android 단일 코드베이스" 부분), **ADR-002**(최소 OS: Android minSdk 24 / API 33 persist 분기 불필요), ADR-005(Android 원격 STT 고지 문구는 iOS만 해당하게 조정 가능).
   - 영향 NFR: NFR-01(플랫폼 4종 → 2종). §10.1 실기기 명령 중 `expo run:android` 행.
   - 코드는 Expo 크로스플랫폼 구조 그대로 두었다. Android 분기(persist의 API ≥33 판정, app.json android 블록, `npm run android`)를 삭제하지 않았다.
2. **테스트 러너 패키지**: `@cloudflare/vitest-pool-workers`는 폐기 예정이라 후속 패키지 `@cloudflare/vitest-plugin`(`cloudflareTest`)를 사용했다. §10.1 표기를 바꾸자는 제안이다.
3. **목 경로**: `tests/__mocks__` 대신 `tests/mocks` + jest `moduleNameMapper`를 쓴다. `__mocks__` 자동 목과 setup에서 하는 require가 재귀 오류를 냈기 때문이다.
4. **SQLite 목**: better-sqlite3 대신 Node 내장 `node:sqlite`(DatabaseSync)를 쓴다. 네이티브 빌드가 필요 없다.
5. **마이그레이션 파일 형식**: `.sql` 대신 TS 문자열(`migrations/001_init.ts`)이다. Metro가 .sql을 번들하지 않는다. SQL 내용은 §5.2와 같고 `IF NOT EXISTS`만 추가했다.
6. **Gemini 대화 시작**: contents는 user로 시작해야 해서, openingLine 앞에 합성 user 메시지(SCENE_START)를 둔다. 프롬프트 계약(§6)에 명시하기를 제안한다.
7. **복습 카드 앞면**: `correction.meaningKo`는 DB 컬럼이 없어 카드 앞면 생성(S16)에만 쓴다. S13 기록 상세에는 나오지 않는다. 필요하면 `correction.meaning_ko` 컬럼 추가(마이그레이션 002)를 제안한다.
8. **aliases로 표현할 수 없는 동치**: 21-lessons의 "Jihoon = 아무 이름", "도시명 = 아무 도시", "iced = ice"는 단어 별칭 목록으로 표현할 수 없어 반영하지 못했다. 이런 문장은 따라 하기 일치율이 낮게 나올 수 있다. 와일드카드 토큰(`{name}`) 같은 스키마 확장이 필요하다 → ISS-003.
9. **closingPrompt 원문 없음**: BEG-DAY-01, BEG-TRV-01, ADV-BIZ-01은 21-lessons 원문에 마무리 유도 대사가 없다. 기본값을 넣었다(§5). planner의 원문 보완을 제안한다 → ISS-004.
10. **레벨 변경 시 기본값 재적용**: S14·S03에서 레벨을 바꾸면 ttsRate·koreanHelp도 새 레벨 기본값으로 다시 설정한다. 사용자가 고른 값이 덮어쓰이므로 정책 확인이 필요하다 → ISS-005.
11. **S11 진입 경로**: 설계 화면 표에 S11(카드 목록)로 가는 입구가 없어, S10의 "복습할 카드 없음" 화면에 "카드 목록" 버튼을 두었다. 홈이나 진도 화면에도 입구를 둘지 결정이 필요하다 → ISS-002.

## 5. 알려진 제한 / [가정]
**다음 실행 재개 지점** — 코드 작업은 남은 것이 없다. 남은 것은 모두 사람 환경 준비 후 수동으로 할 일이다.
1. Xcode 설치 → TASK-003 (`npx expo run:ios --device`, 기기·iOS 버전 기록)
2. Gemini 키 → TASK-024 (`wrangler dev` 실호출 1회)
3. Cloudflare 계정 → TASK-029 (배포·health·eval-live 결과 첨부)
4. 이후 `app/tests/manual/device-checklist.md` 수행 → TASK-020·021·022·037·046·047의 수동 기록

[가정] 목록
- 콘텐츠: closingPrompt 3건. BEG-DAY-01 "Is there anything else I can get you?", BEG-TRV-01 "Is there anything else I can help you with?", ADV-BIZ-01 "Is there anything else you want to go over before we wrap up?".
- 콘텐츠: aliases 추가. INT-TRV-01 "512"; BEG-BIZ-01 okay=ok; ADV-BIZ-01 we'd=we had, two-year, fifty-two thousand; ADV-TRV-01 "10:40"=ten forty/1040, third=3rd.
- 콘텐츠: diagnosis.json 6문항 한국어 번역(10-research §2 기반), 21-lessons 판정 공통값(successMin 4 / almostMin 3, maxTurns 12).
- 비교: 축약형 동치표, 숫자의 쉼표·콜론 제거.
- SRS: 30일 단계에서 성공하면 30일을 유지한다.
- 레슨 완료 시점 = 피드백 화면 도달(markCompleted).
- STT: 무음 5초 / 최대 60초. 녹음 저장(persist)은 iOS와 Android API ≥33에서만.
- TTS 속도: 0.75x → rate 0.75 (실기기에서 들어 보고 조정).
- 타임아웃: 클라이언트 10/10/18초, 프록시 8/8/15초. 이력 한 줄 상한 2000자.
- Gemini 429 구분: quotaId에 PerDay가 있으면 QUOTA_EXCEEDED.
- 모델 ID: `gemini-flash-lite-latest`(turn·hint) / `gemini-flash-latest`(feedback). 실제 무료 한도와 이름은 키 발급 후 확인해야 한다.
- 프록시 URL 미설정이면 INVALID_REQUEST 처리.
- 로컬 ID는 Math.random 기반 UUID v4다(보안 용도 아님).
- 홈 상황 탭 선택은 세션 값(기본 TRV)이다.
- 7일 재설치 후에도 앱 데이터가 유지된다고 가정했다(체크리스트 #19에서 확인).

알려진 제한
- 모든 화면은 jest-expo 환경의 컴포넌트 테스트로만 검증했다. 실제 렌더링·제스처·회전·음성은 아직 확인하지 않았다.
- `expo-speech-recognition`의 `contextualStrings`·`persist` 동작과 녹음 파일 경로(`recordingsDir`)는 목 기준이다.
- 지연 계측(speechEnd→ttsStart)은 사용자가 "보내기"를 누른 시점부터 잰다. 음성 모드에서 인식 결과 확인 단계 때문에, 실제 말 끝 시점과 차이가 있다.
- 오류 화면 문구(ko.errors)는 앱에서 정한 값이다. 프록시 오류 코드와 1:1 대응한다.

## 6. tester에게 전달 (중점 테스트 영역)
- 단어 비교 판정(경계값 80/60, 숫자·축약형·aliases)과 따라 하기 화면의 강조 표시가 맞는지. 특히 §4-8 동치 누락 문장(Jihoon, 도시명, iced).
- 역할극 상태 머신: 오류 → 다시 시도 시 자막·utterance가 중복되지 않는지, 12턴 종료, shouldEnd, 끝내기, 백그라운드 전환.
- 피드백 → 마무리 카드 생성 dedupe, 그리고 복습 SRS 다음 날짜.
- 개인정보: 프록시가 본문을 로그에 남기지 않는지, 앱이 오디오를 보내지 않는지, 녹음 삭제 3지점(시작·레슨 이탈·마무리), 모두 삭제 후 재온보딩.
- 프록시 계약: strict 검증(알 수 없는 필드 거부), 413, 401, 오류 형식.
- 실기기 항목은 `app/tests/manual/device-checklist.md` (iOS만).
