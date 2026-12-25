---
doc_id: iter-04/40-dev-report
stage: dev
iteration: 04
author_agent: developer
inputs: [iter-04/30-design, iter-03/30-design, iter-02/30-design, iter-01/30-design (r2)]
status: ready            # draft | ready | approved | rejected | blocked
next_agent: tester       # [5] 시작 조건(환경 준비)이 남아 STATUS의 다음 차례는 사람이다
issues_closed: [ISS-039, ISS-040, ISS-041, ISS-042, ISS-043, ISS-044, ISS-045, ISS-046, ISS-047, ISS-050, ISS-051]
issues_opened: [ISS-054, ISS-055]
updated: 2026-12-25
---

# 40. 개발 보고서 (iter-04)

요약: TASK 13개(083~095)를 **모두 완료**했다. 자동 테스트는 앱 605/605, 프록시 169/169로 모두 통과하고, 시작할 때 실패하던 5건(TC-018-30, TC-018-31 ×2, TC-P-30 ×2)도 통과한다. iOS 시뮬레이터 Release 빌드도 성공했다.

- **ISS-011 (S2)은 닫지 않았다.** iPhone 17e·17 시뮬레이터의 가로 + 키보드에서 입력창과 "보내기"가 온전히 보이고 한 번 탭으로 전송된다. 실기기 M-23·24로만 닫는다(사람 결정).
- **M-24에 영향을 줄 수 있는 점 1건**: 폰 가로에서 키보드를 닫으면 "힌트"·"대화 끝내기"가 윗부분만 보이고 밀어 올려야 다 보인다(ISS-054, §4-1).
- **확인하지 못한 것**: 실기기, 실제 AI 응답, 실제 음성 입출력. 이월 TASK는 그대로 환경 대기다.
- 커밋·푸시·배포는 하지 않았다.

## 1. TASK 진행
| TASK ID | 상태 | 변경 파일 | 테스트 | 비고 |
|---------|------|----------|-------|------|
| TASK-083 | 완료 | `app/package.json`, `package-lock.json` | `unit/sdk-versions.test.ts`: 잠금 파일에 있는 SDK 지정 모듈 28개 전부, 직접 선언 | 수정 전 잠금 파일로 2건 실패 확인. gesture-handler 3.5.2 → 3.3.0 |
| TASK-084 | 완료 | `app/package.json`(`esbuild ~0.28.0`), `compare.test.ts`, `roleplay.test.tsx` | `unit/zod-version.test.ts`, 시간 측정 2건 수정 | `npm ls esbuild`는 0.28.2 하나 |
| TASK-085 | 완료 | `components/ui.tsx` | `iter04-layout.test.tsx`: 62/62/37, 16/16, Provider 없음, `maxWidth` | |
| TASK-086 | 완료 | `RoleplayScreen.tsx`, `useKeyboardVisible.ts`(신규) | 같은 파일: 압축 배치, 입력창 유지, 회전, 고치는 중 + 초과, 오류, 세로·태블릿 | 시뮬레이터 결과는 §2.3 |
| TASK-087 | 완료 | `useOnline.ts`(신규), `useRoleplayLoop.ts`, `tutorApi.ts`, `context.tsx`, `createServices.ts` | 같은 파일: 회복, 끊김, 앱 복귀, 늦은 확인, 해제, 대화 중 | 실제 연결 변화는 M-34 |
| TASK-088 | 완료 | `useMicCheck.ts`, `MicPermissionModal.tsx`, `ShadowScreen.tsx`, `ReviewScreen.tsx` | `iter04-mic.test.tsx`: S07·S10 공통 6건과 문장·단계 이동 4건. TC-018-31 | 기존 S07·S10 테스트는 수정 없이 통과 |
| TASK-089 | 완료 | `FeedbackScreen.tsx` | 같은 파일: 폰·태블릿 각 4건. TC-018-30 | 실제 음성은 M-32 |
| TASK-090 | 완료 | `proxy/src/handlers/turn.ts`, `prompts/{turn.system.ts,principles.json}`, `scripts/eval-live.ts` | `proxy/tests/iter04.test.ts`: 규칙 표, 문장 나누기, 조각 조합 4,732개 × 5·12턴. TC-P-30 | `eval:live`는 키가 없을 때 exit 2 확인 |
| TASK-091 | 완료 | `lib/meaning.ts`(신규), `lib/cards.ts`, `FeedbackScreen.tsx`, `principles.json` | `iter04-wrapup.test.tsx`, `iter04-mic.test.tsx` | |
| TASK-092 | 완료 | `recordings.ts`, `createServices.ts`, `lesson/[id]/_layout.tsx`, `DoneScreen.tsx` | `iter04-wrapup.test.tsx`: 앱 시작, 레슨 이탈, 마무리 | 설정 "모두 삭제"는 파일을 바꾸지 않음 |
| TASK-093 | 완료 | `DoneScreen.tsx`, `lessonSession.ts`(주석) | 같은 파일: §4.7의 경우와 "홈으로" 뒤 유지 | |
| TASK-094 | 완료 | `app/tests/manual/device-checklist.md` | 문서 | #21·28·30·32 보강, #33(M-34)·#34(M-35) 추가 |
| TASK-095 | 완료 | `loop/iter-04/screens/` | §2 | |

**ISS-014·033**은 설계대로 코드 변경이 없다(실기기 M-27·28, M-13).
**이월 TASK** (068, 003·020·021·022·024·029·037·046·047의 수동 기록): 이번에 진행한 것은 없다.

## 2. 빌드·린트·단위 테스트 결과
### 2.1 자동 테스트 (마지막 코드 기준)
```
$ cd app && npm test                  Test Suites: 41 passed / Tests: 605 passed, 605 total
$ cd app && npm run typecheck         exit 0
$ cd app && npm run validate:content  콘텐츠 검증 통과: 레슨 9개, diagnosis.json, routine.json
$ cd app && npx expo install --check  Dependencies are up to date
$ cd proxy && npm test                Test Files 10 passed / Tests 169 passed (169)
$ cd proxy && npm run typecheck       exit 0
```
- **캐시 없는 실행**: `npm test -- --no-cache` 3회 모두 605/605. 그 뒤 역할극 자막 스크롤을 고쳤고(§2.3), 마지막 코드로 한 번 더 실행해 605/605(52초)다.
- **새 테스트가 결함을 잡는지**: 복사본에서 새 코드 22곳을 하나씩 망가뜨렸고 20곳에서 실패했다. 나중에 고친 자막 스크롤도 따로 망가뜨려 실패를 확인했다. 남은 2곳은 다른 조건과 겹쳐 동작이 달라지지 않는 방어 코드다(압축 배치의 `phone` 조건, `useMicCheck`의 순번 검사).
- **린트**: 설계에 명령이 없어 타입 검사로 대신했다.

### 2.2 네이티브 빌드
| 확인 | 결과 |
|------|------|
| `CI=1 npx expo prebuild --platform ios` | exit 0. `RNGestureHandler (3.3.0)`, `package.json` 변경 없음 |
| 시뮬레이터 Release 빌드 (03/40 §7.3의 명령) | **BUILD SUCCEEDED**, `error:` 0건, 약 11분. 마지막 코드로도 증분 빌드 성공 |
| 앱 번들 키 검색 (`AIza`, `GEMINI_API_KEY`) | 0건 (마지막 빌드에서 확인) |

저장소의 `app/`에서 빌드했다. 깨끗한 복사본에서 `npm ci`부터 한 빌드는 하지 않았다.

### 2.3 시뮬레이터 확인 (iOS 26.5, 저장소 밖의 XCUITest, 한국어 키보드)
| 확인 | iPhone 17e | iPhone 17 | iPad Air 11 (M4) |
|------|-----------|-----------|------------------|
| 가로(양쪽) + 키보드: 입력창·"보내기"가 잘리지 않음 | 확인 | 확인 | 기존 배치 유지 |
| "보내기" 한 번 탭으로 전송 | 확인 (3턴 연속) | 확인 (3턴 연속) | 확인 (1회) |
| "키보드 닫기" 뒤 쓰던 글 유지, 다시 누르면 압축 배치 | 확인 | 확인 | 해당 없음 |
| 고치는 중 + 1000자 초과: 안내·편집창·"보내기"·"취소"가 보임 | 확인 | 확인 | 안 함 |
| 가로 S04·S05·S07·S08 본문의 왼쪽 시작 | 47pt | 62pt | 16pt |
| S05 "시작" 버튼과 화면 아래 끝 사이 (세로 / 가로) | 50 / 36pt | 50 / 36pt | 버튼 온전히 보임 |

- **높이**: iPhone 17e에서 헤더와 키보드 사이는 104pt(설계 추정 105pt), 입력 줄은 61pt, 가장 큰 경우는 100pt다.
- **Dynamic Island**: 시뮬레이터 사진에는 그려지지 않는다. 본문이 안전 영역(17e 47pt, 17 62pt) 안에서 시작하는 것으로 판정했다. 실제 모습은 M-35에서 본다.
- **시험용 변형**: 고치는 중 상태와 3턴 전송은 JS만 바꾼 앱(음성 인식이 1299자 고정 문장을 돌려줌)과 고정 응답 서버로 만들었다. 저장소에는 넣지 않았다.
- **이 확인에서 고친 것**: 키보드를 다시 올리면 자막이 맨 위로 돌아가 있었다. 키보드 애니메이션이 끝난 뒤(`keyboardDidShow`/`DidHide`) 한 번 더 맨 아래로 내리게 했고, 다시 빌드해 확인했다.
- **시험 스크립트 실패 1회**: `rp-input`을 찾지 못해 멈췄다. 입력창은 화면에 있었고, 여러 줄 편집창을 쓴 뒤 다시 만들어진 입력창에 testID가 붙지 않은 것이다. 입력창을 종류로 찾도록 스크립트를 바꾼 뒤 통과했다.

사진: `loop/iter-04/screens/`

## 3. 실행 방법
- **시뮬레이터:** `cd app && npm install && npx expo run:ios`. 전체 빌드 명령은 03/40-dev-report §7.3
- **이미 `app/ios`가 있으면** gesture-handler 버전이 바뀌었으므로 `npx expo prebuild --platform ios`를 다시 한다. 이 Mac은 갱신했다.
- **실기기(폰/태블릿):** `cd app && npx expo run:ios --device --configuration Release`. 지금 기기에 설치된 앱에는 이번 수정이 없으므로 다시 설치해야 한다.
- **프록시 서버:** `cd proxy && npm install && npx wrangler dev`
- **필요한 환경변수:** 변경 없음. `app/.env.example`, `proxy/.dev.vars.example` 참조

## 4. 설계 변경 제안 (임의 변경 없이 제안만)
1. **ISS-054 (S4 제안): 폰 가로에서 키보드를 닫은 배치.** 텍스트 입력 상태에서는 하단 칸의 50% 상한 때문에 "힌트"·"대화 끝내기" 줄이 윗부분 몇 pt만 보인다. 이전부터 있던 배치이고 설계 §4.2도 평소 배치를 그대로 두도록 해서 고치지 않았다. 그러나 M-24의 기대("힌트·끝내기가 나옴")와 어긋날 수 있다. 낮은 화면에서는 키보드를 닫은 뒤에도 입력창과 "보내기"를 한 줄에 두는 방법을 제안한다.
2. **ISS-055 (S4 제안): 압축 배치의 자막 여백.** 17e에서 자막 칸이 43pt인데 위아래 여백은 평소 값이라 마지막 자막이 글자의 일부만 보인다. 압축 배치에서만 여백을 줄이는 것을 제안한다.
3. **시간 측정 테스트 1건이 남아 있다.** `compare.test.ts`의 "50단어 문장 처리 < 50ms"도 한 번 잰 시간으로 판정한다. §10.1 목록은 "50단어 문장 50ms 미만"만 적어 그대로 두었다. 같은 방식으로 고치는 것을 제안한다.

**설계와 다른 명령 1건**: 패키지는 `npx expo install` 대신 `app/AGENTS.md`의 규칙대로 `npx @expo/agent-cli install`로 설치했다. 버전 결과는 같고 `AGENTS.md`는 바뀌지 않았다.

## 5. 알려진 제한 / [가정]
**설계에 세부가 없어 정한 것** `[가정]`
- `useMicCheck`: 진입 때 확인을 통과했어도 기능 조회가 실패하면 확인 실패로 본다. 확인 중에 문장을 옮기면 결과가 거부여도 안내 창을 띄우지 않고, 다음에 누를 때 다시 확인한다.
- S09 "그만두기"는 그 카드의 이전 점수 표시도 지운다. 저장된 최고 점수는 그대로다.
- 카드 앞면의 정답 비교에는 카드 뒷면 문장(`corrected`, 비면 `natural`)을 쓴다.
- `useOnline`: 연결 확인 자체가 실패하면 지금 값을 유지한다.

**제한**
- `BEG-TRV-01`의 모범 대화는 8줄이라, 추가한 `eval:live` 사례의 이력은 7줄(시작 대사 + 3턴)이다. 설계의 "모자라면 ai 줄로 끝나는 데까지"를 따랐다.
- 영어 키보드, 큰 글자 설정, iPad Split View에서는 배치를 보지 않았다.
- `proxy/.dev.vars`는 개발 중(19:15)에 생겼다. 내용은 읽지 않았고, 실키 점검(M-21)도 실행하지 않았다.

## 6. tester에게 전달 (중점 테스트 영역)
- **고친 기존 테스트:** 설계 §10.1 목록의 7개 파일뿐이다. `git diff -- app/tests proxy/tests`로 대조해 달라. 이 diff에는 문서인 `device-checklist.md`도 나온다.
- **스냅숏:** open·closing에 `The next rule overrides every rule above about asking questions.` 한 줄씩만 늘었다. final은 그대로다.
- **종료 응답 (ISS-041):** 조합 테스트에 없는 문장 부호와 약어. 끝내는 응답에 `?`가 남으면 재발이다.
- **마이크 상태:** 확인 중 이동, 안내 창을 닫은 뒤 재시도, 설정 앱에서 권한을 바꾸고 돌아온 경우.
- **S08 배치:** 키보드를 올린 채 회전, 영어 키보드, 고치는 중 전환. XCUITest에서는 입력창을 `app.textFields`로도 찾아야 할 수 있다(§2.3).
- **깨끗한 복사본에서의 빌드:** `npm ci`부터 다시 확인해 달라.

**ACCEPTANCE 자체 점검**
- [x] 빌드 성공 (§2.2)
- [x] 단위 테스트 전부 통과 (앱 605, 프록시 169)
- [x] TASK별 상태와 사유 (§1)
- [x] 로컬 실행 방법 (§3)
- [x] frontmatter 완성, status: ready
