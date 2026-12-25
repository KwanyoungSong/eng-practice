---
doc_id: iter-05/40-dev-report
stage: dev
iteration: 05
author_agent: developer
inputs: [iter-05/30-design, iter-05/21-routine-patch, iter-01/20-prd (r4), loop/BACKLOG]
status: ready            # draft | ready | approved | rejected | blocked
next_agent: tester
issues_closed: [ISS-039, ISS-052, ISS-053, ISS-054, ISS-055, ISS-056, ISS-058, ISS-059, ISS-060, ISS-062, ISS-063, ISS-064, ISS-065, ISS-067, ISS-068, ISS-069]
issues_opened: [ISS-071, ISS-072]
updated: 2026-12-26
---

# 40. 개발 보고서 (iter-05)

요약
- TASK 18개(096~113)의 코드와 자동 테스트를 모두 끝냈다. 그중 **TASK-102는 부분 완료**다. 피드백 모델을 정식 이름으로 고정하지 못했다(§3.3, ISS-071).
- 자동 테스트: 앱 712/712, 프록시 225/225. 앱 테스트는 10회 연속과 캐시 없이 3회 모두 100%였다.
- 실제 AI 측정: 대화 중 고쳐 말하기 30/40 → **40/40**, 마무리 유도 7/10 → **10/10**.
- iOS 시뮬레이터 Release 빌드에 성공했다.
- **[5] 전에 필요한 일 (사람 또는 메인 세션)**: ① 프록시 배포 ② 기기 앱 재설치. 새 네이티브 모듈 `expo-symbols`가 들어가서 예전 앱으로는 확인할 수 없다.
- 실기기에서만 확인되는 ISS-011·014·033·061·070은 닫지 않았다.

## 1. TASK 진행
| TASK ID | 상태 | 변경 파일 | 테스트 | 비고 |
|---------|------|----------|-------|------|
| 096 | 완료 | `app/src/services/clock.ts`(신규), `useRoleplayLoop.ts`, `speech.ts`, `context.tsx`, `createServices.ts` | `unit/iter05` 시계, 전체 검색 테스트 | 반복 실행 결과는 §2 |
| 097 | 완료 | `proxy/scripts/eval-judge.ts`(신규), `eval-live.ts`, `.gitignore` | `iter05-eval.test.ts` | 키가 없으면 exit 2 확인 |
| 098 | 완료 | `proxy/src/handlers/retry.ts`(신규), `turn.ts`, `hint.ts`, `feedback.ts`, `common.ts`, `gemini.ts`, `llm.ts`, `router.ts` | `iter05.test.ts` | |
| 099 | 완료 | `prompts/schemas.ts`, `turn.system.ts`, `principles.json`(버전 `2026-12-25.4`) | `iter05.test.ts`, 스냅숏 | 필드 순서 확인은 §3.4 |
| 100 | 완료 | (문구 조정 0번) | — | 첫 측정에서 합격 (§3.1, §3.2) |
| 101 | 완료 | `handlers/feedback.ts` | `iter05.test.ts`, `component/iter05-mic` (S09·S13) | |
| 102 | **부분** | `proxy/wrangler.toml` | — | 대화 모델은 고정, 피드백은 별칭 유지 (§3.3) |
| 103 | 완료 | `services/audioSession.ts`(신규), `recordings.ts` | `unit/iter05`, `unit/services-speech`, `component/iter05-screens` | 효과는 실기기 M-36에서만 확인됨 |
| 104 | 완료 | `lib/voices.ts`(신규), `speech.ts` | `unit/iter05` | |
| 105 | 완료 | `components/MicButton.tsx`(신규), `package.json` | `component/iter05-mic` | `app/AGENTS.md`는 원본 그대로 |
| 106 | 완료 | `useRoleplayLoop.ts`, `RoleplayScreen.tsx`, `lib/latency.ts` | `component/iter05-roleplay`, `unit/iter05` | |
| 107 | 완료 | `RoleplayScreen.tsx` | `component/iter05-roleplay`, `iter04-layout` | 사진 §2.2 |
| 108 | 완료 | `ShadowScreen`, `RoleplayScreen`, `FeedbackScreen`, `ReviewScreen`, `useMicCheck.ts` | `component/iter05-mic`, `iter04-mic` | |
| 109 | 완료 | `TutorialScreen.tsx`, `app/tutorial.tsx`, `services/finishSetup.ts`(모두 신규), `_layout.tsx`, `LevelScreen`, `DiagnosisScreen` | `component/iter05-screens` | |
| 110 | 완료 | `SettingsScreen.tsx`, `repos/settings.ts`, `i18n/ko.ts` | `component/iter05-screens`, `unit/iter05` | |
| 111 | 완료 | `HomeScreen.tsx`, `content/routine.json` | `component/iter05-screens`, `unit/iter05` | |
| 112 | 완료 | `app/tests/manual/device-checklist.md` | (문서) | 수동 항목 40개 |
| 113 | 완료 | `proxy/vitest.config.ts` | §2 | |

## 2. 빌드·린트·단위 테스트 결과
| 확인 | 결과 |
|------|------|
| `cd app && npm test` | 712/712 (시작 623) |
| 같은 명령 10회 연속, `-- --no-cache` 3회 | 최종 코드로 13회 모두 712/712. 그 전에 네이티브 빌드와 함께 돌려 바쁜 상태(load average 최고 54)에서도 13회 모두 712/712 |
| `cd app && npm run typecheck` / `npm run validate:content` | exit 0 / exit 0 (레슨 9개, diagnosis, routine) |
| `npx expo install --check` | Dependencies are up to date |
| `cd proxy && npm test` / `npm run typecheck` | 225/225 (시작 176) / exit 0 |
| prebuild → Release 시뮬레이터 빌드 | **BUILD SUCCEEDED**, `error:` 0건 (약 15분) |
| 앱 번들에서 `AIza`, `GEMINI_API_KEY` 검색 | 0건 |
| 린트 | 두 폴더 모두 린트 명령이 없다. 타입 검사로 대신했다 |

- `app/tests`에서 `performance.now`, `setTimeout(`, `Date.now(` 검색 결과는 0건이다(검색식을 담은 `unit/iter05.test.ts` 자신은 제외). 이 검색을 테스트로도 넣었다. 남은 `toBeLessThan(100)` 5곳은 점수 비교다.
- **프록시의 성질 테스트 1건이 바쁜 컴퓨터에서 실패했다.** 약 9천 번 반복하는 `iter04.test.ts` 테스트가 vitest의 기본 제한 5초를 넘었다(평소 1.5초). 단언은 그대로 두고 `vitest.config.ts`의 제한을 60초로 늘렸다.

### 2.1 고친 기존 테스트
설계 §10.1 목록 안의 것은 적힌 이유로만 고쳤다. **목록 밖이거나 이유가 다른 것**은 아래와 같다. 확인을 부탁한다.

| 테스트 | 바꾼 것 | 이유 |
|------|--------|------|
| `app/tests/unit/services-speech.test.ts` (목록 밖) | 녹음 멈춤: `remove` 1회 → `pause`, 플레이어 1개 재사용 | ADR-031이 `remove`를 금지한다 |
| 〃 | 고른 음성 `en-gb-1`이 쓰임 → 쓰이지 않음 | §5.3 규칙 1·4 (미국 영어만) |
| `app/tests/component/tester-iter04.test.tsx` TC-008-40 (목록 밖) | 응답 뒤 빈 입력창의 "보내기"가 켜짐 → 꺼짐. 글을 쓴 뒤 켜지는지도 확인 | ISS-068 |
| `app/tests/component/tester-iter02.test.tsx` TC-008-20 | 마지막 응답 `"Reply 12."` → `"Reply 12. Take care! Bye for now!"` | ADR-038 (목록의 이유는 ADR-040) |
| `proxy/tests/handlers.test.ts` | "UPSTREAM_TIMEOUT → 504"에서 가짜 오류를 2번 넣음 | 재시도로 두 번째 호출이 생김 (ADR-036) |
| `app/tests/helpers/services.tsx` | `turnGapMs` 0을 `resetStores`가 아니라 `makeServices`가 DB에 저장 | 화면을 그릴 때 DB에서 설정을 다시 읽어, 스토어에만 넣으면 지워진다 |

- 스냅숏 3개에서 바뀐 줄은 §7의 문구뿐이다: 중급 recastPolicy, 출력 형식의 `recast`, "Recast check" 블록, 10턴의 마무리 문장.

### 2.2 시뮬레이터 확인 (iOS 26.5, 저장소 밖의 XCUITest, 한국어 키보드)
| 확인 | iPhone 17e | iPhone 17 | iPad Air 11 (M4) |
|------|-----------|-----------|------------------|
| 가로 + 키보드: 입력창·"보내기"가 한 줄에 온전히 보임 | 확인 | 확인 | 확인 |
| 가로 + 키보드: 한 줄짜리 자막 두 개가 온전히 보임 | 확인 (78~121pt, 칸 78~126) | 확인 | 해당 없음 |
| 키보드를 닫으면 입력창·힌트·끝내기가 밀지 않아도 보임 | 확인 | 확인 | 해당 없음 |
| 고치는 중 + 1299자 + 키보드: 편집창·"보내기"·"취소"·"키보드 닫기"·길이 안내 | 확인 | 확인 | 확인 |
| 가로 오류: "다시 시도"가 보이고 눌러서 회복 | 확인 | 확인 | 확인 |
| 말하기 버튼: S07·S08·S09·S10의 대기 → 듣는 중 → 기다림 | 확인 | 확인 | 확인 |
| S10 "그만두기" → 대기 상태로 | 확인 | 확인 | 확인 |
| 튜토리얼: 첫 실행 4쪽, 밀어도 뒤로 안 감, 설정에서 닫기, 다음 실행에 안 나옴 | 확인 | 확인 | 확인 |
| 튜토리얼, 글자 크기 최대(세로·가로): 버튼이 모두 보임 | 확인 | 안 함 | 안 함 |

- iPad 복습 시험은 첫 실행에서 실패했다. 시뮬레이터 4대가 동시에 돌던 때(load average 300 이상)로, 30초 안에 홈이 뜨지 않았다. 부하를 낮추고 같은 앱으로 다시 돌려 통과했다.
- 같은 부하에서 iPad의 문장 "I want to change rooms"가 "I"로만 전송된 일이 1회 있었다. 부하가 낮을 때 다시 하니 전체가 전송됐다. 시험 도구가 화면 갱신보다 빨리 누른 것으로 보이지만 원인을 확정하지는 못했다 `[가정]`. 실기기 M-23에서 보낸 글이 온전한지 함께 봐 달라.

- 음성 인식과 AI 응답은 가짜다. JS만 바꾼 시험용 앱(정해진 문장을 돌려줌)과 고정 응답 서버를 썼고 저장소에는 넣지 않았다. 소리, 실제 음성 인식, 무음 모드는 확인하지 않았다.
- **이 확인에서 고친 것**: iPhone 17e 가로 + 키보드에서 짧은 자막이 두 개 쌓이면 윗줄이 잘렸다. 자막 사이 간격을 없애 두 줄이 온전히 보이게 하고 다시 확인했다.
- 사진은 `loop/iter-05/screens/`에 있다.

## 3. 실제 AI 측정 (2026-12-25, 프록시를 거치지 않고 어댑터를 직접 호출)
원문은 `proxy/eval-out/*.jsonl`(git 제외)에 있다. 집계는 도구의 1차 판정이다. **tester가 원문을 읽고 바로잡아야 한다**(M-21).

### 3.1 고쳐 말하기 (합격선: 34/40, 문장마다 7, 문법 설명 0)
| 프롬프트 | 모델 | R1 | R2 | R3 | R4 | 합계 | 문법 설명 | 판정 |
|------|------|----|----|----|----|------|------|------|
| `.3` (바꾸기 전) | gemini-flash-lite-latest | 3 | 9 | 10 | 8 | 30/40 | 0 | 불합격 |
| `.4` | gemini-flash-lite-latest | 10 | 10 | 10 | 10 | 40/40 | 0 | 합격 |
| `.4` | **gemini-3.5-flash-lite** | 10 | 10 | 10 | 10 | 40/40 | 0 | 합격 |

### 3.2 마무리 유도 (합격선: 8/10)
| 프롬프트 | 모델 | 마무리 유도 | AI가 먼저 끝냄 | 판정 |
|------|------|------|------|------|
| `.3` | gemini-flash-lite-latest | 7/10 | 3 | 불합격 |
| `.4` | gemini-flash-lite-latest | 10/10 | 0 | 합격 |
| `.4` | **gemini-3.5-flash-lite** | 10/10 | 0 | 합격 |

대화 모델은 설계 규칙대로 `gemini-3.5-flash-lite`로 고정했다.

### 3.3 피드백 모델 비교 (고정 대화 3개 × 5번, 프롬프트 `.4`)
| 후보 | 교정 (≥90%) | G2 잘못된 교정 (≤0.2) | 조건 판정 (≥90%) | p90 (≤10초) | 오류율 (≤10%) | 판정 |
|------|------|------|------|------|------|------|
| gemini-flash-lite-latest | 90% (18/20) | 0 | 100% | 4.7초 | 0% | **합격** |
| gemini-3.5-flash-lite | 85% (17/20) | 0 | 100% | 2.2초 | 12% (2/17) | 불합격 |
| gemini-3.8-flash | — | — | — | — | 100% (15/15) | 응답을 한 번도 받지 못함 |
| gemini-3.6-flash (예비) | — | — | — | — | 100% (15/15) | 응답을 한 번도 받지 못함 |

- **선택: 피드백은 별칭 `gemini-flash-lite-latest`를 유지한다.** 합격선을 넘은 후보가 이것뿐이다. `wrangler.toml`에 이유를 적었다.
- **차이는 작다.** 두 lite의 교정 점수 차이는 20개 중 1개다. 별칭이 확실히 낫다고 말할 만한 표본이 아니다. 정해 둔 횟수(5번)를 결과를 본 뒤에 늘리지는 않았다.
- 두 lite 모두 "Air conditioner is not work"를 자주 놓친다. 별칭은 5번 중 2번, 3.5-lite는 5번 중 3번 교정하지 않았다.
- Flash 2종은 503, 15초 시간 초과, 한도 초과로만 끝났다. 이 키로 그 시각에 쓸 수 없었다는 뜻이며, 질이 나쁘다는 뜻은 아니다.
- 한국어 설명은 두 lite 모두 대체로 자연스럽다. G3에서는 두 모델 다 틀리지 않은 "Hmm, I'm not sure. I need to think about it."을 목표 표현으로 바꾸라고 한 번씩 권했다.

### 3.4 필드 순서와 응답 시간
- **J9 확인**: 새 프롬프트의 recast 응답 80개 모두 `recast`가 첫 필드였다. 예 (gemini-3.5-flash-lite, R3): `{"recast": "want to exchange this shirt", "reply": "You want to exchange this shirt? Was there something wrong with it?", "shouldEnd": false, "clarification": false, "sayThis": null}`
- **시간**: 고정한 대화 모델의 응답은 중간값 1.2초, 최대 4.8초(한 번에 5초인 상한에 가깝다). 피드백 최대 5.0초(9초 상한 안). §6.1의 숫자는 그대로 두었다.
- **503**: 새 프롬프트의 대화 측정 112번 중 12번이었다(고정한 3.5-lite는 52번 중 2번). 재시도가 필요하다는 ADR-036의 전제와 맞는다.

## 4. 실행 방법
- **시뮬레이터:** `cd app && npm install && npx expo run:ios`. 전체 빌드 명령은 iter-03/40-dev-report §7.3
- **실기기(폰/태블릿):** `cd app && npx expo run:ios --device --configuration Release`. **이번에는 꼭 다시 설치해야 한다.** 점검 항목은 `app/tests/manual/device-checklist.md`
- **프록시 서버:** 로컬은 `cd proxy && npm run dev`. 배포는 `cd proxy && npx wrangler deploy --secrets-file .dev.vars` (developer는 배포하지 않았다)
- **실제 AI 측정:** `cd proxy && npm run eval:live`, `npm run eval:live -- --measure recast`(또는 `wrapup`, `feedback --models a,b,c`). 같은 프롬프트로 이미 잰 만큼은 다시 부르지 않는다. 새로 재려면 `proxy/eval-out/`의 해당 파일을 옮긴다
- **환경변수:** `app/.env`(`EXPO_PUBLIC_PROXY_URL`, `EXPO_PUBLIC_APP_TOKEN`), `proxy/.dev.vars`(`GEMINI_API_KEY`, `APP_TOKEN`). 예시 파일은 바뀌지 않았다

## 5. 설계 변경 제안 (임의 변경 없이 제안만)
1. **피드백 모델 (ISS-071)**: 정식 이름으로 고정하려면 다시 재야 한다. 추천은 Flash가 응답하는 시간대에 후보마다 10번 이상 재는 것이다.
2. **종료 인사 목록의 "see you" (ISS-072)**: "I see you have a reservation."도 인사로 본다. 설계의 목록을 그대로 구현했다. 문장 앞이나 끝에 있을 때만 인정하는 것을 제안한다.
3. **고치는 중의 편집창 높이**: 폰 가로에서 키보드를 닫은 채 고치면 편집창(최대 120)의 아래쪽이 잘려 칸 안에서 밀어야 한다. "보내기"와 "취소"는 보인다. 압축 배치처럼 64로 낮추는 것을 제안한다. 설계에 없어서 바꾸지 않았다.
4. **경로 표기**: 설계의 `/v1/turn`은 실제로 `/v1/chat/turn`이다. 코드는 그대로 두었다.
5. **§2.1의 목록 밖 테스트 수정**에 대한 확인을 요청한다.

## 6. 알려진 제한 / [가정]
- [가정] ISS-070의 원인은 무음 모드다. 설정값과 앱 시작 때의 호출만 테스트했다. 소리가 실제로 나는지는 M-36에서만 알 수 있다.
- [가정] 음성을 지정하고 3초 안에 시작하지 않으면 실패로 본다. 느린 첫 재생이 두 번 들리면 값을 늘려야 한다(M-37).
- [가정] 고른 음성이 기기에서 지워졌으면 설정 화면에서는 "자동 (추천)"이 선택된 것으로 보인다. 저장된 값은 지우지 않으므로 그 음성을 다시 받으면 다시 쓰인다.
- [가정] 따라 하기의 말한 시간(초)은 버튼 옆 글자로 남겼다. PRD에 언급이 없어 없애지 않았다.
- 전에 영국 영어 음성을 골라 둔 사용자는 "자동"으로 바뀐다(§5.3 규칙 1). 미국 영어 음성만 목록에 나온다.
- 다시 말해 보기의 상태 글자 testID가 `fb-say-status-{i}`에서 `fb-say-{i}-status`, `fb-say-stop-{i}-status`로 바뀌었다(공용 버튼으로 옮김).

## 7. tester에게 전달 (중점 테스트 영역)
1. **프록시 배포와 기기 앱 재설치가 끝났는지 먼저 확인**한다. 배포본이 예전이면 고쳐 말하기와 재시도가 옛 동작이다.
2. `proxy/eval-out/*.jsonl` 원문을 읽고 §3의 집계를 다시 판정한다. 특히 문법 설명이 섞이지 않았는지, 고친 표현이 자연스러운지 본다.
3. 역할극의 차례 넘김: 간격 중 끝내기·이탈·설정 변경, 재시도 연속 실패, 고치기와 간격이 겹칠 때.
4. 실기기: M-23·24(ISS-011), M-27·28(ISS-014), M-36(ISS-070), M-37(ISS-061), M-13(ISS-033).
5. 튜토리얼: iPad에서 글자 크기를 최대로 했을 때, VoiceOver로 쪽을 넘길 때 제목으로 초점이 가는지. 둘 다 이번에 확인하지 않았다.
