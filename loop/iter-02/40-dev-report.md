---
doc_id: iter-02/40-dev-report
stage: dev
iteration: 02
author_agent: developer
inputs: [iter-02/30-design, iter-02/21-lessons-patch, iter-01/30-design (r2)]
status: ready            # draft | ready | approved | rejected | blocked
next_agent: tester
issues_closed: [ISS-002, ISS-003, ISS-004, ISS-005, ISS-006, ISS-007, ISS-008, ISS-009, ISS-010, ISS-012, ISS-013, ISS-015, ISS-016, ISS-017, ISS-018, ISS-019, ISS-020, ISS-021, ISS-024]
issues_opened: []
updated: 2026-12-25
---

# 40. 개발 보고서 (iter-02)

요약: TASK 21개(048~068) 중 **완료 19 / 부분 2 / 미완료 0**. 앱 382건, 프록시 85건의 자동 테스트가 모두 통과했다. 시작 기준선의 실패 11건(ISS-006·007)도 해결됐다.

- **부분 2건**: TASK-068은 실기기·실키 점검이 환경 대기다. TASK-054는 코드와 새 테스트는 끝났지만 완료 기준 하나를 확인하지 못했다(§1 비고).
- **ISS 21건**: 19건 해결. ISS-011·014는 코드와 자동 테스트가 끝났고 실기기 확인만 남아 "진행"으로 두었다.
- **tester가 먼저 볼 것**: 설계 §10.1의 "고칠 수 있는 기존 테스트" 목록에 없는 기대값 1건을 바꿨다(§4-1).
- 커밋·푸시·배포는 하지 않았다.

## 1. TASK 진행
상태 기준은 iter-01과 같다. **완료** = 완료 기준을 자동 테스트로 충족. **부분** = 완료 기준 중 확인하지 못한 것이 있음.

| TASK ID | 상태 | 변경 파일 | 테스트 | 비고 |
|---------|------|----------|-------|------|
| TASK-048 | 완료 | `proxy/src/validate.ts`, `handlers/turn.ts` | `iter02.test.ts`: 이력 25/26줄(turn·hint·feedback), 1000/1001자, `targetExpressions` 있음·없음·모르는 필드. TC-P-04 9건 | |
| TASK-049 | 완료 | `proxy/src/prompts/{phase,turn.system,build}.ts`, `principles.json`, `handlers/turn.ts` | 단계 경계 1·9·10·11·12, 물음표 제거, 스냅숏 3종 | 문장을 나눌 때 `Mr.` 같은 약어는 문장 끝으로 보지 않는다 |
| TASK-050 | 완료 | `proxy/src/handlers/{common,feedback}.ts`, `prompts/feedback.system.ts` | 통과·거부 예시 5개, 한글·빈 값 교정 제거, 대안 한글 502 | |
| TASK-051 | 완료 | `proxy/scripts/eval-live.ts` | 타입 검사, 키 없으면 exit 2 | 실키 결과는 TASK-068 |
| TASK-052 | 완료 | `app/src/services/speech.ts`, `i18n/ko.ts`, `package.json` | 종료 경로 3종 + 타임아웃에서 1회, `stop()` 뒤 0회, 없는 음성 ID | `Google` 문구 0건, `android` 스크립트 없음 |
| TASK-053 | 완료 | `app/src/services/speech.ts`, 녹음 화면 4개 | 조각 합치기, 5초/3초 무음, `cancel()` 뒤 콜백 0회, 시작 옵션 | |
| TASK-054 | **부분** | `app/src/components/useRoleplayLoop.ts`, `RoleplayScreen.tsx` | 레슨 속도 0.75가 시작 대사·응답에 적용 | "기존 테스트가 **수정 없이** 통과"는 **확인하지 못했다**. 054와 055를 한 번에 구현해 중간 상태가 없었다. 수정한 기존 테스트는 모두 통과 |
| TASK-055 | 완료 | 같은 파일, `state/conversationSession.ts`, `lib/latency.ts` | 자동 전송, 고치기 창, 고치기·취소, 전송 중 끝내기, 오류·재시도, 계측 | |
| TASK-056 | 완료 | `RoleplayScreen.tsx`, `components/ui.tsx`(`KeyboardSafe`) | 폰·태블릿 구조, `scrollToEnd`, 탭 유지, 목표 접기 | 실제 키보드 동작은 TASK-068 |
| TASK-057 | 완료 | `FeedbackScreen.tsx`, `KoreanNote.tsx`, `services/tutorApi.ts` | 목표 표현 5개 전송, 오류별 버튼, 설명 표시 규칙, 빈 인식·권한·오류 | |
| TASK-058 | 완료 | `ReviewScreen.tsx` | 빈 인식·오류 때 카드 그대로, 512 = five twelve, 이탈 | |
| TASK-059 | 완료 | `lib/compare/{align,hints,normalize}.ts`, `content/schema.ts` | §5.4 기대값 5행, 검증 실패 픽스처, 50단어 50ms 미만 | |
| TASK-060 | 완료 | `app/scripts/{lesson-md,build-lessons}.ts`, 레슨 JSON 9개 | 원문+패치 대조, 행 부족·문구 불일치·열 순서 오류, TC-011-04 | |
| TASK-061 | 완료 | `useFocusKey.ts`, `services/nav.ts`, 라우트 4개, `ProgressScreen.tsx` 등 | 실제 라우터로 갱신·홈 1겹·첫 로드 1회·카드 장수 | |
| TASK-062 | 완료 | `app/_layout.tsx`, `lesson/[id]/_layout.tsx`, `ko.ts` | 라우트 15개 제목, 뒤로 버튼 유무·이동 | |
| TASK-063 | 완료 | `ui.tsx`(`ListItem`·`ListRow`), 목록 화면 6개 | 높이 ≥ 44, S10 버튼 역할 없음, S13·S14 스크롤 1개 | |
| TASK-064 | 완료 | `data/repos/settings.ts` | §5.2 예 2개, 행 삭제, 재오픈 | |
| TASK-065 | 완료 | `migrations/002_correction_meaning.ts`, `data/db.ts`, `repos/conversation.ts`, `ConversationDetailScreen.tsx` | v1→v2 데이터 유지, 실패 시 버전 그대로, 뜻 표시 | |
| TASK-066 | 완료 | `ShadowScreen.tsx`, `DoneScreen.tsx`, `state/lessonSession.ts` | 녹음 중 이동, 뜻 항상 표시, 두 번 열어도 1회 기록 | |
| TASK-067 | 완료 | `app/tests/component/full-path.test.tsx` | 12턴 → 피드백(이력 25줄) → 마무리 → 다음 날 복습 | |
| TASK-068 | **부분** | `app/tests/manual/device-checklist.md` (#20~27 추가) | — | 문서 보강 완료. 점검은 **환경 대기**(Xcode·기기·Gemini 키 없음) |

iter-01에서 이월된 TASK 9건(003·020·021·022·024·029·037·046·047)의 수동 기록도 환경 대기 그대로다.

## 2. 빌드·린트·단위 테스트 결과
```
$ cd app && npm test -- --testTimeout=30000 --no-cache
Test Suites: 29 passed, 29 total / Tests: 382 passed, 382 total      exit 0
$ cd app && npm run typecheck                                        exit 0
$ cd app && npm run validate:content
콘텐츠 검증 통과: 레슨 9개, diagnosis.json, routine.json              exit 0
$ cd proxy && npm test
Test Files 6 passed (6) / Tests 85 passed (85)                       exit 0
$ cd proxy && npm run typecheck                                      exit 0

$ cd app && CI=1 npx expo export --platform ios --output-dir <임시>
entry-….hbc (3.7MB) 생성. 번들 안 AIza 0건, GEMINI_API_KEY 0건
$ cd proxy && npx wrangler deploy --dry-run                          성공 (실제 배포 안 함)
$ cd proxy && npm run eval:live                                      키 없음 → exit 2 (예상대로)
```
- 시작 기준선은 앱 283/285, 프록시 62/71이었다(앱은 이번에 다시 실행해 확인, 프록시는 설계 §10.1 기록).
- 린트 명령은 설계에 없어 타입 검사로 대신했다. 네이티브 빌드(`expo run:ios`)는 Xcode가 없어 실행하지 못했다.

## 3. 실행 방법
- **시뮬레이터:** Xcode 설치 후 `cd app && npm install && npx expo run:ios`
- **실기기(폰/태블릿):** `app/README.md`의 "iOS 실기기 설치" 절차 → `cd app && npx expo run:ios --device`. 점검은 `app/tests/manual/device-checklist.md`
- **프록시 서버:** 로컬은 `cd proxy && npx wrangler dev`(`.dev.vars` 필요). 배포는 iter-01/40 §3과 같다.
- **배포 순서: 프록시 먼저, 앱 나중.** 옛 프록시는 새 필드 `targetExpressions`를 400으로 거부한다.
- **필요한 환경변수:** 변경 없음. `app/.env.example`, `proxy/.dev.vars.example` 참조
- **레슨 JSON 재생성:** `cd app && npx tsx scripts/build-lessons.ts`

## 4. 설계 변경 제안 (임의 변경 없이 제안만)
1. **§10.1 테스트 수정 목록에 1건 추가.** `roleplay.test.tsx`의 "힌트 실패 시 targetExpressions 표시"는 뜻이 없는 문구 `• There's a problem with my room.`을 기대했다. ISS-007로 뜻이 생겨 화면이 `… — 방에 문제가 있어요.`로 바뀌므로 기대값을 새 문구로 바꿨다. 이 파일은 목록에 있지만 이 이유는 적혀 있지 않다. 사후 승인이 필요하다.
2. **§5.4 별칭 적용 범위 명시.** `compareHintsFor`는 설계대로 레슨 전체 별칭의 합집합을 돌려준다. 그대로 쓰면 목표 문장에 없는 별칭이 바르게 말한 단어를 바꾼다(ADV-BIZ-01의 `we'd ← we had` 때문에 "I wish we had more time."이 감점). 그래서 `compareSentence`가 목표 문장에 없는 별칭 키를 무시하게 했다.
3. **ISS-025.** 이번에도 `--testTimeout=30000`을 붙여야 캐시 없는 환경에서 안전하다. jest 설정에 넣는 것은 범위 밖이라 하지 않았다.

## 5. 알려진 제한 / [가정]
**설계에 세부가 없어 정한 것** `[가정]`
- S08 하단 컨트롤을 `SafeAreaView`(아래쪽)로 감쌌다. 하단 고정으로 바뀌어 홈 표시줄과 겹칠 수 있기 때문이다.
- 듣는 중에는 "키보드로 입력" 전환을 막았다. 말하다 만 문장이 자동 전송되는 것을 막기 위해서다.
- 고치는 중 "취소" 버튼의 문구는 `취소`, 복습·다시 말해 보기의 일시 오류 문구는 `다시 말해 주세요`다.
- S13에 대안 표현(`noCorrectionAlternative`)을 새로 표시했다. §4.3 표가 S13에도 이 항목의 설명 규칙을 요구하는데 화면에 없었다.
- `KoreanNote`에 설계의 `text`·`testID` 말고 `textTestID`, `open`, `onOpen`을 더했다. 태블릿에서 교정 카드를 바꿨다 돌아와도 펼친 설명을 유지하기 위해서다.
- 홈은 헤더 뒤로 버튼과 밀어서 뒤로 가기를 모두 껐다(§4.4 "뒤로 없음").

**실기기·실키로만 확인할 수 있는 것**
- 키보드 위치 계산, 연속 인식의 결과 조각 형식, 오디오 mode, TTS 음량. 되돌리는 상수는 `STT_CONTINUOUS`와 `VOICE_END_SILENCE_MS`(`speech.ts`), `editHoldMs`(`useRoleplayLoop.ts`)다.
- `cancel()` 직후 곧바로 다시 녹음하면, 앞 인식의 늦은 종료 이벤트가 새 인식을 끝낼 수 있다. iOS 모듈 소스를 읽고 추정한 것이며 재현하지 못했다.
- 마무리 유도와 목표 표현 인용은 프롬프트 내용까지만 자동 검증했다. 실제 모델이 따르는지는 `eval:live`로 봐야 한다.

## 6. tester에게 전달 (중점 테스트 영역)
- **역할극 턴 루프**: 고치기·끝내기·화면 이탈이 응답 도착과 겹칠 때 자막, 턴 수, DB 저장이 맞는지. 테스트 도우미의 `editHoldMs` 기본값은 0이고, 고치기 창은 값을 따로 준 테스트에서만 확인한다.
- **12턴 경로**: 10·11·12턴 프롬프트, 이력 25줄 피드백, 복습 카드까지.
- **비교 엔진**: 와일드카드 경계(0·1·3·4단어)와 별칭이 섞인 문장.
- **고친 기존 테스트**: `git diff -- app/tests proxy/tests`로 §10.1 목록과 §4-1을 대조.
- **수동 점검**: 체크리스트 #20~27은 환경이 준비된 뒤에 할 수 있다.

**ACCEPTANCE 자체 점검**
- [x] 빌드: JS 번들 생성 성공 (네이티브 빌드는 Xcode 없음)
- [x] 단위 테스트 전부 통과 (앱 382, 프록시 85)
- [x] TASK별 상태와 사유
- [x] 로컬 실행 방법
- [x] frontmatter 완성, status: ready
