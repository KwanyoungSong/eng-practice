---
doc_id: iter-03/40-dev-report
stage: dev
iteration: 03
author_agent: developer
inputs: [iter-03/30-design, iter-02/30-design, iter-01/30-design (r2)]
status: ready            # draft | ready | approved | rejected | blocked
next_agent: tester
issues_closed: [ISS-025, ISS-026, ISS-027, ISS-028, ISS-029, ISS-030, ISS-031, ISS-032, ISS-034, ISS-035, ISS-036, ISS-037, ISS-038, ISS-048, ISS-049]
issues_opened: [ISS-039, ISS-050, ISS-051]
updated: 2026-12-25
---

# 40. 개발 보고서 (iter-03)

> **추가 (2026-12-25, 판정 뒤 되돌림 수정)**: ISS-048(네이티브 iOS 빌드 실패)을 고쳤다. 내용과 최신 실행 결과는 **§7**에 있다. §1~§6은 첫 개발 때의 기록이며, "네이티브 빌드 미실행"과 테스트 건수는 §7이 최신이다.
>
> **추가 2 (2026-12-25)**: ISS-049(본문이 헤더에 가려짐)를 고쳤다. 내용과 최신 테스트 건수는 **§8**에 있다.

요약: TASK 14개(069~082)를 **모두 완료**했다. 자동 테스트는 앱 472건, 프록시 134건이 통과했다. 시작할 때 실패하던 5건(TC-008-21, TC-011-21, TC-013-20, TC-014-20·21)도 통과한다.

- **알려진 불안정 1건**: 시간을 재는 기존 테스트가 캐시 없는 실행 4회 중 1회 실패했다. ISS-039로 등록했다(§4-1).
- **ISS 16건**: 13건은 코드로 해결했다. ISS-011·014는 실기기 확인, ISS-033은 M-13 결과가 있어야 한다.
- **하지 못한 것**: Xcode, CocoaPods, Gemini 키가 없어 네이티브 빌드, 실기기 점검, 실키 점검은 실행하지 못했다. 이월 TASK도 그대로 환경 대기다.
- 커밋·푸시·배포는 하지 않았다.

## 1. TASK 진행
| TASK ID | 상태 | 변경 파일 | 테스트 | 비고 |
|---------|------|----------|-------|------|
| TASK-069 | 완료 | `proxy/src/validate.ts` | `proxy/tests/iter03.test.ts`: 1000/1001자, AI 줄만 있는 피드백 400과 LLM 호출 0회, 레슨 9개 본문 32KB 미만 | |
| TASK-070 | 완료 | `proxy/src/handlers/turn.ts`, `prompts/{principles.json,turn.system.ts}`, `scripts/eval-live.ts` | 후처리 표 4행과 추가 3행, 프롬프트 문장, 스냅숏 3종 | 키가 없으면 exit 2 확인. 실키 결과는 M-21 |
| TASK-071 | 완료 | `app/package.json`, `tests/globalSetup.js`, `tests/helpers/proxy.ts`, `app/README.md` | §2의 환경 확인 | |
| TASK-072 | 완료 | `app/src/services/autosave.ts`, `state/lessonSession.ts`, S05·S07·S09·S10·S16 화면 | `iter03-screens.test.tsx`: 자리마다 저장 실패, 로그에 내용 없음. TC-013-20 | |
| TASK-073 | 완료 | `app/src/components/useRoleplayLoop.ts` | `iter03-roleplay.test.tsx`: 대화 생성·발화·끝내기 저장 실패, `checkMic` 예외. TC-009-20~24 | |
| TASK-074 | 완료 | `useRoleplayLoop.ts`, `RoleplayScreen.tsx`, `services/tutorApi.ts` | 1001자 → 편집창, 1000자로 줄여 전송, 취소, 텍스트 모드, 앱·프록시 상한 일치. TC-008-21 | |
| TASK-075 | 완료 | `useRoleplayLoop.ts`, `RoleplayScreen.tsx`, `FeedbackScreen.tsx`, `DoneScreen.tsx` | 재생·듣기·대기·고치는 중 끝내기, 계속하기, 나가기, 완료 기준 | |
| TASK-076 | 완료 | `RoleplayScreen.tsx` | 중복 요청 1회, 늦은 성공·실패 버림, 새 턴에서 재요청, 대화 종료. TC-011-21 | |
| TASK-077 | 완료 | `RoleplayScreen.tsx` | 1180×820에서 배너·힌트 위치, `scrollTo({y: 0})`, 폰 배치 | 실제 화면은 M-24 |
| TASK-078 | 완료 | `ShadowScreen.tsx`, `ReviewScreen.tsx`, `services/{context.tsx,createServices.ts}` | 이동·이탈 때 정지, 듣는 중 비활성, 정지 → 듣기 순서. TC-014-20·21 | 실제 소리는 M-31 |
| TASK-079 | 완료 | `components/FeedbackParts.tsx`(신규), `FeedbackScreen.tsx`, `ConversationDetailScreen.tsx`, `ReviewCardsScreen.tsx` | S13 전체 항목, S09와 문구 일치, 없는 레슨, S11 제목 | `feedback.test`·`progress.test`는 수정 없이 통과 |
| TASK-080 | 완료 | `FeedbackScreen.tsx` | 폰·태블릿 가리기, 뜻 없음·한글 없음, 빈 인식·권한 거부 뒤 복원 | |
| TASK-081 | 완료 | `ProgressScreen.tsx` | UTC 23시 대화가 한국 날짜로 표시 | |
| TASK-082 | 완료 | `app/tests/manual/device-checklist.md` | 문서 | #6·13·21 보강, #28~32와 M-13 판정표 추가. 점검 수행은 TASK-068 |

**이월 TASK** (068의 점검 수행, 003·020·021·022·024·029·037·046·047의 수동 기록): 환경 대기. 이번에 진행한 것은 없다.

## 2. 빌드·린트·단위 테스트 결과
```
$ cd app && TZ=UTC npm test
Test Suites: 33 passed, 33 total / Tests: 472 passed, 472 total      exit 0
$ cd app && npm run typecheck                                        exit 0
$ cd app && npm run validate:content
콘텐츠 검증 통과: 레슨 9개, diagnosis.json, routine.json              exit 0
$ cd proxy && npm test
Test Files 8 passed (8) / Tests 134 passed (134)                     exit 0
$ cd proxy && npm run typecheck                                      exit 0

$ cd app && CI=1 npx expo export --platform ios --clear --output-dir <임시>
entry-….hbc (3.7MB) 생성. 번들 안 AIza·GEMINI_API_KEY 0건
$ cd proxy && npx wrangler deploy --dry-run                          성공 (배포 안 함)
$ cd proxy && npm run eval:live                                      키 없음 → exit 2 (예상대로)
```
**테스트 환경 확인 (TASK-071)**
- `npm test -- --no-cache`를 4회 돌렸다(1회는 `TZ=UTC`). 시간 초과는 0건이다. `TZ=UTC`로 돌린 첫 회에 471/472(ISS-039), 나머지 3회는 472/472였다.
- `proxy/node_modules`의 이름을 바꾼 상태에서도 `loadProxy`를 쓰는 두 파일이 모두 통과했다(42/42). 확인 뒤 되돌렸다.

**새 테스트가 결함을 잡는지 확인**: 제품 코드에서 수정한 곳 9군데를 하나씩 되돌리거나 망가뜨렸고, 9군데 모두 새 테스트가 실패했다. 이 과정에서 `autosave` 로그 테스트가 오류 객체의 유출을 못 잡는 것을 찾아 고쳤다.

**린트**: 설계에 명령이 없어 타입 검사로 대신했다.

## 3. 실행 방법
- **시뮬레이터:** Xcode·CocoaPods 설치 후 `cd app && npm install && npx expo run:ios`
- **실기기(폰/태블릿):** `app/README.md`의 "iOS 실기기 설치" → `cd app && npx expo run:ios --device`. 점검은 `app/tests/manual/device-checklist.md`
- **프록시 서버:** `cd proxy && npm install && npx wrangler dev` (`.dev.vars` 필요)
- **배포 순서: 프록시 먼저, 앱 나중.** 옛 프록시는 500자를 넘는 발화를 400으로 거부한다.
- **필요한 환경변수:** 변경 없음. `app/.env.example`, `proxy/.dev.vars.example` 참조

## 4. 설계 변경 제안 (임의 변경 없이 제안만)
설계와 다르게 구현한 곳은 없다.
1. **ISS-039: 시간 측정 테스트.** `compare.test.ts`의 "50단어 문장 50ms 미만"은 한 번 실행한 실제 시간을 잰다. 캐시 없는 실행에서는 변환 부하 때문에 넘을 수 있다. §10.1의 고칠 수 있는 테스트 목록에 없어 그대로 두었다. 여러 번 재서 중간값으로 판정하는 방법을 제안한다.
2. **esbuild 의존성.** `loadProxy`가 쓰는 `app/node_modules/.bin/esbuild`는 `tsx`를 통해 들어온 간접 의존성이다. `tsx`가 바뀌면 사라질 수 있으니 `devDependencies`에 직접 적는 것을 제안한다.

## 5. 알려진 제한 / [가정]
**설계에 세부가 없어 정한 것** `[가정]`
- 발화 0개 안내가 보이는 동안에는 입력창을 포함한 하단 컨트롤 전체를 안내로 바꾼다. 고치던 문장은 "대화 계속하기"를 누르면 다시 나온다.
- 같은 턴에서 힌트를 다시 요청하면 새 힌트가 올 때까지 이전 힌트를 남겨 둔다.
- 후처리에서 응답이 질문 여러 문장뿐이면 `shouldEnd=false`로 바꾸고 원래 응답 전체를 보낸다.
- S11에서 레슨 목록을 읽지 못하면 카드 목록은 보이고 출처만 레슨 ID로 나온다.
- 마무리에서 녹음 삭제가 실패하면 안내하지 않는다. 다음에 앱을 켤 때 다시 지운다.

**실기기·실키로만 확인할 수 있는 것**
- 재생을 멈춘 직후 마이크에 소리가 남는지(M-31), iPad 가로 + 키보드에서 안내가 보이는지(M-24), 여러 줄 편집창의 실제 높이(M-26).
- 모델이 조기 종료 규칙을 따르는지(M-21). 자동 테스트는 프롬프트 문구와 후처리까지만 확인한다.

## 6. tester에게 전달 (중점 테스트 영역)
- **고친 기존 테스트:** `git diff -- app/tests proxy/tests`를 설계 §10.1 목록과 대조해 달라. 목록에 있는 7개 파일만 기대값이나 준비 코드를 고쳤다. 목록 밖에서는 `services-speech.test.ts`에 테스트 1건을 **추가만** 했다.
- **스냅숏:** 바뀐 줄은 설계 §7의 문구(원칙 2, 원칙 8, open·closing의 마지막 한 줄)뿐이다.
- **역할극 종료 경합:** 발화 0개 안내, 고치기 창, 힌트 대기가 겹칠 때 상태와 저장.
- **저장 실패:** 여러 자리가 함께 실패할 때 끝까지 진행되는지, 마무리 안내가 나오는지.
- **S09와 S13:** 레벨(현재 레벨과 대화할 때의 레벨)과 한국어 설명 설정을 섞은 표시.
- **수동 점검:** 체크리스트 #6·13·21·28~32는 환경이 준비된 뒤에 할 수 있다.

**ACCEPTANCE 자체 점검**
- [x] 빌드: iOS JS 번들 생성 성공 (네이티브 빌드는 Xcode가 없어 미실행)
- [x] 단위 테스트 통과: 앱 472, 프록시 134 (캐시 없는 실행의 불안정 1건은 ISS-039)
- [x] TASK별 상태와 사유
- [x] 로컬 실행 방법
- [x] frontmatter 완성, status: ready

## 7. 되돌림 수정: ISS-048 네이티브 iOS 빌드 실패 (2026-12-25)
결과: 저장소의 `app/`에서 iOS 시뮬레이터 빌드가 **성공**한다(Release·Debug). 범위는 ISS-048뿐이며 화면·로직 코드는 바꾸지 않았다. 되돌림 1회차다(docs/02 §3 상한 2회).

### 7.1 원인과 수정
- **원인:** `react-native-worklets`와 `react-native-reanimated`는 `expo-router`의 peer 의존성(`*`)이다. `package.json`에 없어서 npm이 최신 버전을 골랐다. 이 버전들은 Expo SDK 58 지정 버전보다 높다. worklets 0.15.0은 `WORKLETS_STABLE_API_TARGET` 정의를 요구하는데 `expo-modules-core` 58.2.4에는 그 정의가 없어 컴파일이 멈췄다.
- **수정:** 두 라이브러리를 지정 버전으로 직접 선언했다. 이제 `expo install --check`의 검사 대상이다.

| 파일 | 변경 |
|------|------|
| `app/package.json` | `react-native-worklets` `0.13.3`, `react-native-reanimated` `4.7.1` 추가 (범위 없이 고정) |
| `app/package-lock.json` | worklets 0.15.0 → 0.13.3, reanimated 4.9.0 → 4.7.1과 그에 따른 의존성 표기 |
| `app/tests/unit/native-versions.test.ts` (신규) | 두 라이브러리마다 2건: 선언 버전, 잠금·설치 버전이 `expo/bundledNativeModules.json`과 같은지 |

설치는 `app/AGENTS.md`의 규칙대로 `npx @expo/agent-cli install react-native-worklets react-native-reanimated`로 했다. 이 도구가 `app/AGENTS.md`의 스킬 목록도 바꿔서 그 변경은 되돌렸다.

### 7.2 실행 결과
| 확인 | 결과 |
|------|------|
| `cd app && npm test` | **492/495 통과, 3건 실패** (exit 1). 수정 전 같은 환경에서 488/491, 같은 3건 실패 |
| `cd proxy && npm test` | **144/146 통과, 2건 실패**. 프록시는 이번에 바꾸지 않음 |
| `cd app && npm run typecheck` | exit 0 |
| `cd app && npm run validate:content` | 통과 |
| `cd app && npx expo install --check` | `Dependencies are up to date` (수정 전에도 같은 출력이라 이 결과만으로는 근거가 되지 않음) |
| 새 테스트의 결함 검출 | 수정 전 `package.json`·잠금 파일로 되돌리면 4건 모두 실패, 수정 후 4건 통과 |
| 빈 폴더에서 `npm ci` | 두 버전이 그대로 설치됨. 새 테스트 4건과 타입 검사 통과 |
| `CI=1 npx expo prebuild --platform ios` (pod install 포함) | 성공. `RNWorklets (0.13.3)`, `RNReanimated (4.7.1)` |
| 시뮬레이터 **Release** 빌드 | **BUILD SUCCEEDED**, `error:` 0건, 약 10분 |
| 시뮬레이터 **Debug** 빌드 | **BUILD SUCCEEDED**, `error:` 0건 |
| Release 앱 실행 (iPhone 17, iOS 26.5) | 설치·실행 성공, 첫 화면(S01) 표시, 25초 뒤에도 실행 중. 헤더 겹침(ISS-049)은 그대로 보임 |

**실패 5건은 모두 기존 실패다.** 이번 변경 때문에 생긴 실패는 없다.
- 앱 3건: TC-018-30 1건, TC-018-31 2건 → ISS-040 재현 테스트
- 프록시 2건: TC-P-30 → ISS-041 재현 테스트

### 7.3 실행 방법 (네이티브 빌드)
```
cd app && npm install
CI=1 npx expo prebuild --platform ios
cd ios && xcodebuild -workspace app.xcworkspace -scheme app -configuration Release \
  -sdk iphonesimulator -destination 'platform=iOS Simulator,name=iPhone 17,OS=26.5' \
  -derivedDataPath <임시 폴더> build
```
- 앱까지 바로 띄우려면 `cd app && npx expo run:ios` (이번에 이 명령 자체는 실행하지 않음).
- **이미 `app/ios`가 있으면** 라이브러리 버전이 바뀌었으므로 prebuild(또는 `pod install`)를 다시 해야 한다. 이 Mac의 `app/ios`는 이미 갱신했다.

### 7.4 확인하지 못한 것 / 새 이슈
- **실기기 빌드·설치:** 서명 인증서가 아직 유효하지 않아 시도하지 않았다. 실기기용(arm64 기기 SDK) 빌드도 하지 않았다.
- 첫 화면 이후의 화면은 시뮬레이터에서 조작하지 않았다.
- `app/.env`가 없어 프록시 주소 없이 빌드했다. AI 대화는 확인하지 않았다.
- **ISS-050 (신규, S4 제안):** 같은 이유로 `react-native-gesture-handler`도 3.5.2로 설치되어 SDK 지정 `~3.3.0`과 다르다. 빌드는 성공하고, 이번 범위가 아니어서 고치지 않았다.

### 7.5 tester에게 전달
- ISS-048 재검증: §7.3 명령으로 빌드하고, 전체 테스트의 실패가 위 5건뿐인지 확인해 달라.
- 앱 코드(`app/src`)는 두 라이브러리를 직접 쓰지 않고 `expo-router`를 통해서만 들어온다. 화면 이동이 정상인지 시뮬레이터에서 볼 것을 권한다. jest는 네이티브 동작을 검사하지 못한다.

## 8. 되돌림 수정: ISS-049 본문이 헤더에 가려짐 (2026-12-25)
결과(되돌림 2회차, 상한 2회): 헤더가 있는 모든 화면에서 본문이 헤더 아래에서 시작한다. iPad 홈의 "진도"·"설정"도 세로·가로 모두 눌린다. iPhone 17·iPad Air 11 시뮬레이터(iOS 26.5)에서 확인했고, **실기기에서는 확인하지 않았다**. 범위는 ISS-049뿐이다.

작업 중 사용자도 "아이폰 상단의 뒤로 버튼과 화면명이 버튼과 텍스트를 가린다"고 알려 왔다. 같은 증상으로 보고 뒤로 버튼이 있는 S05~S08을 함께 확인했다.

### 8.1 원인과 수정
- **원인:** `expo-router` 58은 iOS 26 이상(Liquid Glass)에서 `headerTransparent`의 기본값이 `true`다(`native-stack/types.d.ts`의 설명, `useHeaderConfigProps.js`의 `usesSystemBackground`). 투명 헤더에서는 본문이 화면 맨 위(y=0)부터 놓이는데, 앱에는 헤더 높이만큼 비우는 처리가 없었다. 헤더가 탭도 가로챘다. 50-test-report §9.4의 [가정](`Screen`에 여백 처리 없음)은 증상과 맞지만, 바뀐 기본값이 근본 원인이다.
- **수정:** Stack 두 곳에 `headerTransparent: false`를 지정했다. 화면마다 여백을 넣는 방법보다 바꾸는 곳이 적고, `Screen`을 쓰지 않는 역할극(S08)과 태블릿 2칸 화면에도 똑같이 적용된다.

| 파일 | 변경 |
|------|------|
| `app/src/app/_layout.tsx` | 루트 Stack `screenOptions`에 `headerTransparent: false` |
| `app/src/app/lesson/[id]/_layout.tsx` | 레슨 Stack에 같은 설정 |
| `app/tests/component/header-overlap.test.tsx` (신규) | Liquid Glass를 켠 상태로 라우트 15개 × 폰·태블릿 = 30건. 보이는 헤더가 모두 불투명인지 확인 |

보이는 차이: 헤더가 흰 배경과 아래쪽 구분선이 있는 막대가 된다. 스크롤한 본문이 헤더 뒤로 비치지 않는다.

### 8.2 실행 결과
| 확인 | 결과 |
|------|------|
| 새 테스트 30건 | 수정 전 30건 모두 실패 → 수정 후 30건 통과 |
| `cd app && npm test` | **522/525, 3건 실패** (늘어난 30건은 새 테스트) |
| `cd proxy && npm test` | **144/146, 2건 실패** (프록시 변경 없음) |
| 타입 검사(app, proxy), 콘텐츠 검증 | 모두 통과 |
| 시뮬레이터 Release 빌드 (저장소의 `app/ios`, x86_64) | **BUILD SUCCEEDED**, `error:` 0건 |

**새 실패는 없다.** 실패 5건은 모두 기존 재현 테스트다: TC-018-30 1건, TC-018-31 2건(ISS-040), TC-P-30 2건(ISS-041).

**시뮬레이터 조작** (저장소 밖에 만든 XCUITest, 새 시뮬레이터에 새로 설치)

| 확인 | iPhone 17 | iPad Air 11 (M4) |
|------|-----------|------------------|
| 라우트 15개 전부(S01~S14, S16) 세로·가로: 헤더 아래 끝보다 위에 있는 글자·버튼 | 0개 | 0개 |
| 헤더 아래 끝 → 본문 시작(y, pt), 세로 | 116 → 132 (S08은 124) | 86 → 102 |
| 〃 가로 | 78 → 94 (S08은 86) | 86 → 102 |
| 홈 "진도"·"설정"을 위 20%·가운데 50%·아래 90%에서 탭, 세로·가로 (12회) | 12회 모두 열림 | 12회 모두 열림 |
| 열린 화면에서 뒤로 → 홈 | 정상 | 정상 |

- **수정 전 대조 (iPhone 17):** 같은 앱에 수정 전 JS만 넣어 같은 시험을 돌렸다. 확인한 S01·S03·S04가 세로·가로 모두 실패했다(본문 시작 y=16). 버튼은 세로에서 아래쪽 90% 지점만 반응했고, 가로에서는 6회 모두 반응이 없었다. 이 지점에서 원인이 확인되어 대조 시험은 중단했다. iPad의 수정 전 결과는 50-test-report §9.4에 있다.
- **시험 스크립트 문제로 다시 실행한 것:** 첫 실행들은 시뮬레이터 첫 부팅 부하로 앱이 늦게 뜨거나, 스크립트가 마이크 권한 창을 처리하지 못해 중간에 실패했다. 대기 시간과 권한 창 처리를 고쳐 다시 실행한 결과가 위 표다. 앱 코드와 판정 기준은 바꾸지 않았다.
- **화면:** `screens/ISS049-fixed-{S01,S04,S05,S07,S08}-iphone17-{portrait,landscape}.png`, `screens/ISS049-fixed-{S04,S07,S08,S14}-ipad-air11-{portrait,landscape}.png`

### 8.3 확인하지 못한 것 / 새 이슈
- **실기기:** 이번 수정본을 설치하지 않았다. 이미 설치된 앱에는 다시 빌드해 설치해야 반영된다.
- iOS 26 미만은 시뮬레이터가 없어 확인하지 않았다. 이전 버전의 기본값은 원래 불투명이다.
- S08·S09는 `app/.env`가 없어 대화 시작 전 화면과 오류 화면까지만, S10·S11·S13은 데이터가 없는 상태로 보았다. S08에서 키보드를 올린 배치도 보지 않았다.
- **ISS-051 (신규, S3 제안):** iPhone을 가로로 돌리면 본문 왼쪽 일부가 Dynamic Island에 가린다(홈의 "초급", "비즈니스" 앞부분). 본문이 좌우 안전 영역을 쓰지 않기 때문이며, 헤더와 무관해 이번에 고치지 않았다. 화면: `screens/ISS051-S04-iphone17-landscape-island.png`

### 8.4 설계 변경 제안
- 설계에는 헤더의 투명 여부가 적혀 있지 않다. iter-02 설계 §4.4(헤더 제목과 뒤로 가기)에 "모든 Stack은 `headerTransparent: false`"를 추가할 것을 제안한다. 새 Stack을 만들 때 같은 문제가 다시 생기는 것을 막는다.

### 8.5 tester에게 전달
- §7.3 명령으로 빌드한 뒤 iPhone·iPad에서 겹침과 홈 "진도"·"설정" 탭을 다시 확인해 달라.
- 전체 테스트의 실패가 위 5건뿐인지 확인해 달라.
