---
doc_id: iter-03/40-dev-report
stage: dev
iteration: 03
author_agent: developer
inputs: [iter-03/30-design, iter-02/30-design, iter-01/30-design (r2)]
status: ready            # draft | ready | approved | rejected | blocked
next_agent: tester
issues_closed: [ISS-025, ISS-026, ISS-027, ISS-028, ISS-029, ISS-030, ISS-031, ISS-032, ISS-034, ISS-035, ISS-036, ISS-037, ISS-038]
issues_opened: [ISS-039]
updated: 2026-12-25
---

# 40. 개발 보고서 (iter-03)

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
