---
doc_id: iter-01/60-review
stage: review
iteration: 01
author_agent: reviewer
inputs: [iter-01/20-prd (r2), iter-01/21-lessons, iter-01/30-design (r2), iter-01/40-dev-report, iter-01/50-test-report, loop/BACKLOG, app/, proxy/]
status: ready            # draft | ready | approved | rejected | blocked
next_agent: orchestrator
issues_closed: []
issues_opened: [ISS-008, ISS-009, ISS-010, ISS-011, ISS-012, ISS-013, ISS-014, ISS-015, ISS-016, ISS-017, ISS-018, ISS-019, ISS-020, ISS-021, ISS-022, ISS-023]
updated: 2026-12-24
---

# 60. 교차 리뷰

> 방법: 코드는 읽기만 했다(실행·수정 없음). `loop/iter-01/screens/`에 이미지가 없어서 UX는 코드(레이아웃 분기·스타일·터치 영역) 기준으로 봤다. 실기기에서 확인해야 하는 항목은 **[실기기 확인 필요]**로 표시했다.
> 범위: Android 제외(ISS-001). Android 관련 코드·설정은 결함으로 세지 않았다. 기존 ISS-001~007과 같은 내용은 새로 등록하지 않고 ID로만 참조했다.

## 1. 총평 (5줄 이내)
- 구조는 설계를 잘 따랐다. 어댑터 경계, 서버 쪽 결정적 후처리, strict 검증, 무로그 덕분에 보안·개인정보 쪽 위험은 낮다. 키 노출 경로는 찾지 못했다.
- 결함은 주로 **jest 컴포넌트 테스트로는 보이지 않는 곳**에 있다. 실제 화면 배치(키보드·스크롤·헤더), 화면 재진입 시 갱신, 오디오 콜백 예외 경로, 그리고 프롬프트 내용이 콘텐츠 원문의 의도와 맞는지가 그렇다.
- 가장 큰 문제 3개는 다음과 같다. (1) 폰 역할극 화면에서 키보드가 입력창을 가리고 컨트롤이 화면 밖으로 밀린다(ISS-011, S2). (2) 마무리 유도 대사가 마지막 응답에만 들어간 뒤 대화가 바로 끝나 C4를 달성할 수 없다(ISS-008). (3) 피드백 프롬프트에 목표 표현이 빠져 있다(ISS-009).
- 새로 등록한 ISS는 16건이다(S2 1 · S3 8 · S4 7). 기존 ISS-006(S2)도 아직 열려 있어 반복 종료 조건(S2=0)을 충족하지 않는다.

## 2. 발견 사항
| ISS | 관점 (코드/UX/콘텐츠/요구사항) | 심각도 | 근거 (파일:라인 / 스크린샷) | 내용 | 개선 제안 |
|-----|------------------------------|-------|---------------------------|------|----------|
| ISS-011 | UX | **S2** [실기기 확인 필요] | `app/src/screens/RoleplayScreen.tsx:288-299`(폰은 Screen 하나에 목표→자막→배너→컨트롤 순서), `:262-268`(TextInput), `app/src/components/ui.tsx:78-81`(Screen = 일반 ScrollView). `app/src`에서 `KeyboardAvoidingView`·`automaticallyAdjustKeyboardInsets`·`keyboardShouldPersistTaps`·`scrollToEnd`를 grep하면 0건 | iPhone 역할극 화면의 입력 영역 문제. ① 턴이 쌓이면 마이크·보내기·힌트 버튼이 자막 아래로 밀려 화면 밖으로 나간다. 자동 스크롤이 없어서 매 턴 손으로 내려야 한다. ② 텍스트 모드(REQ-009, 마이크 불가 시 대체 경로 REQ-018)에서 키보드를 올려도 ScrollView 인셋이 바뀌지 않는다. 그래서 대화가 길어지면 입력창과 "보내기"가 키보드 뒤에 숨는다. ③ 키보드가 열린 상태에서 "보내기"를 누르면 첫 탭은 키보드만 닫는다(RN 기본값 `keyboardShouldPersistTaps="never"`). 핵심 기능인 대화의 대체 입력 경로가 막힐 수 있어서 S2로 분류했다 | 자막은 별도 ScrollView에 두고 새 줄이 생기면 `scrollToEnd`한다. 컨트롤은 화면 하단에 고정한다. `KeyboardAvoidingView`(iOS `behavior="padding"`) 또는 `automaticallyAdjustKeyboardInsets`를 쓰고 `keyboardShouldPersistTaps="handled"`를 준다. M-04 체크리스트에 "텍스트 모드 8턴 이상"을 추가한다 |
| ISS-008 | 요구사항·콘텐츠 | S3 | `proxy/src/prompts/turn.system.ts:53-55`(closingPrompt는 마지막 턴에만 넣음), `proxy/src/handlers/turn.ts:13,21`(마지막 턴이면 shouldEnd 강제 true), `app/src/screens/RoleplayScreen.tsx:121-124`(그 응답 재생 후 바로 종료). 원문 의도: `21-lessons.md:87,254,310,420,476` "10턴이 되도록 C4가 없으면 … 마무리를 유도", `20-prd.md:143` "12턴 안에 C4가 없으면 … 유도". 레슨 JSON aiRules에도 같은 문장이 있음(`BEG-BIZ-01.json:187` 등) | 마무리 유도 대사(대부분 "Is there anything else…?" 같은 **질문**)를 12번째 AI 응답에만 넣고, 같은 응답에서 대화를 끝낸다. 그래서 ① 사용자는 유도에 답할 기회가 없어 C4(감사·마무리)를 이 장치로는 절대 채울 수 없다. ② AI가 질문을 던진 채 대화가 끊긴다(공통 원칙 8 "인사로 자연스럽게 끝낸다"와 충돌). ③ 마지막이 아닌 턴의 프롬프트에는 현재 턴 번호가 없다. 그래서 aiRules의 "10턴이 되도록…" 규칙을 LLM이 지킬 근거가 없다. tester의 TC-P-02는 "12번째 턴에 마무리 + shouldEnd"만 확인해서 의도와 어긋난 것을 놓쳤다. ISS-006 때문에 12턴 경로는 지금 피드백까지 실패한다 | 턴 프롬프트에 매 턴 "Turn n of max"를 넣는다. `turnIndex == maxTurns-2`(10턴)에서 closingPrompt를 지시한다. 마지막 턴에는 "작별 인사로 끝내기(질문 금지)"를 지시한다. 스냅숏·핸들러 테스트로 고정한다. architect가 §6 계약(턴 번호 전달)을 확정한다 |
| ISS-009 | 콘텐츠·코드 | S3 | `proxy/src/prompts/build.ts:46-61`(feedbackSystem 호출에 targetExpressions가 없음), `proxy/src/prompts/feedback.system.ts:5`(인자는 정의만 있고 쓰지 않음), `proxy/src/validate.ts:43-49`(FeedbackRequest에 필드 없음), `app/src/services/tutorApi.ts:106-111`, `principles.json:57`(우선순위 2 "target expressions …") | 피드백 프롬프트는 "2) 목표 표현을 안 쓰거나 잘못 쓴 곳"을 교정 우선순위로 주고, goodPoint도 "목표 표현을 바르게 쓴 발화를 우선"하라고 한다. 그런데 정작 **레슨 목표 표현 목록을 LLM에 주지 않는다**. 그래서 PRD §5.3 교정 우선순위 2)와 "잘한 점 = 목표 표현 인용"을 LLM이 지어서 추측하게 된다. TC-P-09·스냅숏은 존재 여부만 봐서 잡지 못했다 | `/v1/feedback` 요청에 `targetExpressions`를 추가한다(hint와 같은 스키마). `feedbackSystem`에 목록을 넣는다. 스냅숏 테스트에서 목표 표현 5개가 들어가는지 확인한다. 30-design §6 계약을 갱신한다 |
| ISS-010 | 요구사항·UX | S3 | `app/src/screens/RoleplayScreen.tsx:79` `rate: 1.0` 하드코딩. 비교: ListenScreen·ShadowScreen은 `lessonSession.rate` 사용(`ListenScreen.tsx:32`, `ShadowScreen.tsx:35`) | AI 역할극 음성은 레벨 기본값(초급 0.75x), 레슨 안에서 고른 속도, 설정 기본 속도를 모두 무시하고 1.0x로만 나온다. PRD §6 "말하기 속도: 초급 TTS 0.75x 기본"과 REQ-002 "TTS 기본 속도가 새 레벨로 바뀐다"에 어긋난다. 초급 페르소나 P2의 "빠른 원어민 속도를 못 따라감"을 직접 건드린다. 테스트에서 역할극 TTS rate를 검증하지 않았다 | `speakAi`에서 `useLessonSession.getState().rate`(없으면 `settings.ttsRate`)를 쓴다. 역할극 화면에도 속도 토글(SpeedToggle)을 둘지는 설계에서 정한다. 컴포넌트 테스트에 "BEG 역할극 TTS rate 0.75"를 추가한다 |
| ISS-012 | UX (NFR-07) | S3 [실기기 확인 필요] | `app/src/app/_layout.tsx:55-58`(index·onboarding 외에는 Stack.Screen 옵션 없음), `app/src/app/lesson/[id]/_layout.tsx:9`(`headerShown:false`) | [가정] expo-router는 제목을 지정하지 않은 라우트의 헤더에 라우트 이름을 표시한다. 그러면 `lesson/[id]`, `review/index`, `review/cards`, `progress/index`, `progress/conversation/[cid]`, `settings`, `diagnosis`, `level`이 헤더에 영문 경로로 보인다. 한국어 UI 원칙(NFR-07)에 어긋난다. 또 레슨 안쪽 Stack은 헤더가 없어서 듣기→따라 하기→역할극 단계 사이에 "뒤로" 버튼이 없다(제스처만 가능) | 루트 Stack에 모든 라우트의 `Stack.Screen options={{ title: ko.… }}`을 등록한다. 레슨 단계 화면에도 헤더(단계 이름)를 보이거나 화면 안에 뒤로 버튼을 둔다. 라우트 스모크 테스트에서 헤더 제목을 검사한다 |
| ISS-013 | 코드·요구사항 | S3 | `app/src/screens/ReviewScreen.tsx:53-63`(빈 인식 → `compareSentence(card.backEn, "")` = 0점 → `applyResult` 실패 처리, onError NETWORK/UNKNOWN은 `listening=false`만 하고 안내 없음). 비교: `ShadowScreen.tsx:53`(빈 인식이면 "다시 말해 주세요"). `FeedbackScreen.tsx:79`(다시 말해 보기 onError → 0점 표시) | 복습 세션에서 아무 말도 안 했거나 무음 5초로 끝나면(REQ-018) **실패로 채점해 카드를 1일 간격으로 되돌린다**. 30일 단계 카드도 기침 한 번이면 리셋된다(REQ-014 의도와 어긋남). 인식 오류(네트워크 등)가 나면 아무 안내 없이 버튼만 돌아온다. 피드백의 "다시 말해 보기"도 권한 거부·인식 오류가 나면 "다시 해 보기 · 0%"로 보여 사용자가 실패로 오해한다. tester의 TC-014-02는 점수 경계만 봤다 | 빈 인식은 "다시 말해 주세요"로 처리하고 SRS를 갱신하지 않는다. onError는 ShadowScreen처럼 S15 모달이나 안내로 연결한다. 다시 말해 보기는 들어가기 전에 `useMicCheck`를 거친다. "빈 인식 → next_review_date 그대로" 테스트를 추가한다 |
| ISS-014 | 코드 | S3 [실기기 확인 필요] | `app/src/services/speech.ts:20-30`(`Speech.speak`에 onDone만 연결, onError·onStopped 없음), `app/src/screens/RoleplayScreen.tsx:76-80,102,122-125`, `app/src/state/conversationSession.ts:10`(speaking → idle·ended만 허용). `speech.ts:165-171`(`ExpoSpeechRecognitionModule.start`에 iOS 오디오 세션 옵션 미지정) | 역할극은 TTS의 onDone을 받아야 "speaking"에서 벗어난다. 그런데 iOS에서 재생이 onDone 말고 다른 경로로 끝나면 화면이 "speaking"에 멈춘다. 예: 오디오 인터럽션(전화·Siri), 지정한 음성 ID가 OS 업데이트로 사라져 생긴 onError, 시스템 중단. 그러면 마이크·보내기가 계속 비활성이고 "대화 끝내기"만 남는다. 또 [가정] STT가 iOS 오디오 세션을 녹음용으로 바꾼 뒤 TTS 출력이 작아지거나 수화기로 나갈 수 있는데, 이를 막는 카테고리 설정이 코드에 없다 | DeviceTts에서 `onError`·`onStopped`도 `onDone`과 같은 종료 콜백으로 연결한다(`token` 검사는 유지). 텍스트 길이에 비례한 안전 타임아웃을 둔다. STT `iosCategory`(예: playAndRecord + defaultToSpeaker)를 명시한다. M-04·M-05에 "STT 직후 TTS 음량·출력 경로", "재생 중 전화 수신"을 추가한다 |
| ISS-015 | UX·코드 | S3 [실기기 확인 필요] | `app/src/components/useLoad.ts:4-16`(마운트 시 1회만 로드), `app/src/screens/HomeScreen.tsx:19-24`(deps `[s]`), `ProgressScreen.tsx:13-18`, `ReviewScreen.tsx:36`(`nav.back()`으로 홈 복귀), `DoneScreen.tsx:40`(`replace("/")`). `useFocusEffect`를 grep하면 0건 | 홈은 스택 아래에 마운트된 채로 남는다. 그래서 복습을 끝내고 돌아와도 "오늘 복습 N개" 버튼이 그대로라, 눌러도 "복습할 카드가 없어요"가 나온다. 레슨을 마친 뒤 완료 체크(REQ-003)와 연속 학습일(REQ-015)도 다시 진입하기 전까지 갱신되지 않을 수 있다. 컴포넌트 테스트는 매번 새로 렌더해서 드러나지 않았다 | 홈·진도·카드 목록에서 `useFocusEffect`(expo-router)로 `reload()`를 호출한다. 라우트 통합 테스트로 "복습 후 홈 배지 사라짐"을 확인한다 |
| ISS-016 | 요구사항 (NFR-03) | S3 | `app/src/screens/RoleplayScreen.tsx:163-171`(인식 결과는 표시만 함), `:253-260`(사용자가 "보내기"를 눌러야 전송), `:138`(`turnLatency.speechEnd()`를 전송 시점에 기록), `40-dev-report.md:168`(알려진 제한) | 음성 모드에서 매 턴 "말하기 → 인식 결과 확인 → 보내기 탭"이 필요하다. REQ-008 "발화가 끝나면 … AI 응답 음성이 지연 목표 안에 시작"과 설계 §3 시퀀스(자막 표시 후 바로 전송, "고치기"는 선택)와 다르다. 지연 계측이 "보내기" 탭부터 재기 때문에 M-07(중간값 ≤3초)이 실제 체감 지연보다 작게 나온다. developer가 제한으로 적었지만 ISS로 등록되지 않았다 | 둘 중 하나를 고른다(architect 결정). (a) 인식 직후 자동 전송하고 짧은 취소·고치기 창(예: 1.5초)을 둔다. (b) 현행을 유지하되 PRD·설계에 "확인 후 전송"을 명시한다. 어느 쪽이든 `speechEnd`는 STT `end` 이벤트 시점에 기록한다 |
| ISS-017 | 콘텐츠 | S4 | `app/content/lessons/BEG-TRV-01.json:72-74`("Great, thank you. Which gate is it?"로 끝남), `ADV-TRV-01.json:72-74`("Who should I contact about this?"로 끝남), `ADV-DAY-01.json:36`(speaker "User"), `ADV-BIZ-01.json:36`(speaker "Buyer") | 모범 대화 2개가 사용자 쪽 **질문으로 끝나고 답이 없다**. 8줄 상한에 걸려 잘린 것으로 보인다. 듣기 단계(REQ-005)의 장면이 미완결이라 어색하다. 화자 이름도 "User"·"Buyer"·"Guest"·"Jihoon"처럼 레슨마다 달라서, 화면에 "User"라는 시스템 용어가 그대로 보인다 | 앞쪽 두 줄을 합쳐 8줄 안에서 AI 답("Gate 12. Boarding starts at 9:30." 등)으로 끝낸다. 사용자 쪽 화자는 이름 또는 일관된 표기("You")로 맞춘다. planner가 21-lessons 원문을 고친다 |
| ISS-018 | 코드 | S4 | `proxy/src/handlers/common.ts:17-21`(정규화한 문자열의 `includes`), `proxy/src/handlers/feedback.ts:30-35`(original 외 필드는 검사 안 함) | 인용 검증이 글자 단위 부분 문자열이라 "I", "room", "a" 같은 조각도 "사용자 발화의 인용"으로 통과한다(공통 원칙 9 차단이 약함). `corrected`·`natural`·`noCorrectionAlternative.en`에는 한글 검사가 없다. 한국어가 섞인 corrected가 그대로 복습 카드 뒷면(backEn)이 될 수 있다 | 단어 경계로 비교하고 최소 길이(예: 3단어 이상 또는 발화 전체의 50% 이상)를 둔다. 영어 필드에 `HANGUL_RE` 필터를 적용한다(위반 시 해당 교정 제거). 단위 테스트를 추가한다 |
| ISS-019 | UX·요구사항 | S4 | `app/src/screens/FeedbackScreen.tsx:133`(`koreanHelp || level !== "ADV"`), `app/src/screens/ShadowScreen.tsx:89`(`koreanHelp`가 꺼지면 문장 뜻 숨김) | 한국어 설명 설정이 일관되게 적용되지 않는다. ① 초급·중급에서 "한국어 설명 끄기"를 해도 '잘한 점' 한국어 설명은 계속 보인다(REQ-016 "힌트·피드백에서 숨김"에 어긋남). ② 반대로 REQ-016 범위가 아닌 따라 하기 문장의 한국어 뜻(콘텐츠)은 숨긴다. 고급에서는 '잘한 점'에 "한국어로 설명" 버튼이 없다 | 피드백의 모든 한국어 설명을 `showKo` 규칙 하나로 통일한다. 따라 하기 뜻 표시는 설계 S07 기준(항상 표시 또는 별도 토글)으로 정한다 |
| ISS-020 | UX (NFR-02) | S4 [실기기 확인 필요] | `app/src/screens/ShadowScreen.tsx:129`, `FeedbackScreen.tsx:142`, `ReviewScreen.tsx:94`, `SettingsScreen.tsx:71`(Pressable `padding:10` + 1줄 텍스트, minHeight 없음 → 약 37pt). `SettingsScreen.tsx:80`, `ConversationDetailScreen.tsx:46`(폰에서 Screen=ScrollView 안에 Screen 2개 중첩) | 태블릿 목록 항목과 설정의 음성 항목은 터치 높이가 44pt보다 작다(Button·Toggle은 48로 충족). ReviewScreen 태블릿 목록 항목은 `onPress`가 없는데도 버튼처럼 보인다. 설정·대화 상세의 폰 레이아웃은 같은 방향 ScrollView가 중첩돼 스크롤이 이상하게 동작할 수 있다[가정] | 목록 Pressable에 `minHeight: theme.touch`를 준다. 누를 수 없는 항목은 Pressable 대신 View로 둔다. 폰에서 겹치는 Screen은 하나만 쓰고 나머지는 View로 바꾼다 |
| ISS-021 | 코드 | S4 | `app/src/screens/ShadowScreen.tsx:45-58`(onFinal이 녹음 시작 당시의 `idx`·`item`을 캡처), `:72-77,116-118,129`(녹음 중에도 "다음 문장"과 목록 탭이 열려 있음). `DoneScreen.tsx:18-30`(`ran` ref는 마운트 단위라서 스와이프 뒤로가기 → "마무리"로 다시 들어오면 `addSeconds`를 또 실행) | ① 따라 하기 녹음 중에 다른 문장으로 넘어가면, 이전 문장의 인식 결과와 판정이 새 문장 카드에 표시된다(저장은 이전 문장 기준). ② 마무리 화면에 다시 들어오면 학습 시간이 중복으로 더해진다(카드는 dedupe라 괜찮음) | 녹음 중에는 이동 버튼을 비활성화하거나, 이동할 때 `handle.stop()`을 하고 결과를 버린다. 학습 시간 기록은 lessonSession에 "기록됨" 플래그를 두고 한 번만 한다 |
| ISS-022 | 요구사항 | S4 | `app/src/services/speech.ts:166`(`lang:"en-US"` 고정), `proxy/src/handlers/turn.ts:20`, `principles.json:14`(BEG koreanPolicy) | PRD §6 초급 "사용자가 대화 중 한국어로 말하면 … '이렇게 말해 보세요' 영어 문장 1개 제시". 그런데 음성 모드에서 한국어로 말하면 en-US 인식기가 엉뚱한 영어로 받아 적는다. 그래서 sayThis는 사실상 텍스트(키보드) 입력에서만 동작한다. 설계에서 다루지 않은 한계다 | 초급용으로 "한국어로 물어보기" 버튼(ko-KR 1회 인식 → userText 전송)을 둘지, PRD에 "텍스트 입력 한정"이라고 명시할지 planner·architect가 정한다 |
| ISS-023 | 코드·콘텐츠 | S4 [실기기 확인 필요] | `app/src/screens/ShadowScreen.tsx:68`(`contextualStrings: [item.en]`) | 따라 하기 인식에 **목표 문장 전체**를 contextual hint로 준다. [가정] 인식기가 목표 문장 쪽으로 기울어서, 실제 발화가 달라도 일치율이 높게 나올 수 있다. ASR 피드백(M6)의 정직성을 떨어뜨리는 방향이다. 설계(ADR-005·008)에 없는 동작이다 | 실기기에서 hint 있음/없음을 비교한 뒤 결정한다. 유지한다면 고유명사·숫자(aliases 키)만 넣는다. 결정은 dev-report·설계에 기록한다 |

**기존 ISS 참조 (중복 등록 안 함)**
- ISS-006(S2): 12턴 피드백 400. ISS-008과 같은 12턴 경로라서 함께 고치기를 권한다(설계 §6 history 상한 25 이상, 턴 번호 계약). tester 관찰 "retryable=false인데 피드백 '다시 시도' 노출"(`FeedbackScreen.tsx:62`)도 이때 같이 처리한다.
- ISS-001(Android 제외 반영): iOS 사용자에게 보이는 문구에 Android 흔적이 남아 있다. `app/src/i18n/ko.ts:22` "Apple·Google 음성 서버"는 30-design ADR-005 r2("Apple 음성 서버만 적는다, Google 언급 제거")와 다르다. ISS-001 후속 작업으로 문구만 고치면 된다. Android 결함으로는 세지 않았다.
- ISS-007: 대체 힌트에 한국어 뜻이 없다. 이번 리뷰에서 추가 근거는 없다.
- ISS-003: `ShadowScreen.tsx:68` contextualStrings 편향(ISS-023)과 반대 방향이라, 실기기 측정 때 함께 보기를 권한다.

## 3. 관점별 메모
### 3.1 코드
- **설계 준수**: 라우트 17개, 화면 S01~S16, `LlmProvider`/`FakeProvider`, `Authenticator`→`UsageMeter`→handler 순서(`proxy/src/router.ts:59-69`), `ContentSource`, `Entitlements`가 모두 설계 §4·§8과 맞는다. 설계에서 벗어난 곳은 (1) 역할극 음성의 "확인 후 전송"(ISS-016), (2) 따라 하기 `contextualStrings`(ISS-023), (3) SCENE_START 합성 메시지(dev-report §4-6에서 이미 제안됨) 세 가지다.
- **보안**: 문제를 찾지 못했다. 근거는 다음과 같다.
  - AI 키는 Worker `env`에서만 읽는다(`proxy/src/index.ts:6`).
  - 앱 코드에 `GEMINI`·`generativelanguage`가 없다(tester SEC-04를 grep으로 재확인).
  - 토큰은 상수 시간으로 비교한다(`auth.ts:7-13`).
  - 요청은 모두 `z.strictObject`라서 오디오나 알 수 없는 필드가 들어오면 400을 낸다(`validate.ts:10-49`).
  - 로그에는 path·status·ms·code만 남는다(`router.ts:77`).
  - 400 응답 메시지에 zod 이슈 경로·메시지가 300자까지 실리지만, 사용자 문장은 들어가지 않는다.
- **오류 처리**: 프록시의 오류 매핑은 탄탄하다(429 분/일 구분, 타임아웃, 잘못된 JSON). 다만 다음 세 가지는 개선할 만하다(이번에는 ISS로 등록하지 않음, 영향이 작음).
  - 상류 400/403(모델 ID 오류·키 무효)도 `UPSTREAM_ERROR retryable=true`라서 앱이 계속 "다시 시도"를 보여 준다(`gemini.ts:45`).
  - 404·405도 `INVALID_REQUEST` 코드를 쓴다(`router.ts:64-65`).
  - 앱에서는 TTS 예외 경로(ISS-014)와 복습 빈 인식(ISS-013)이 약하다.
- **중복·복잡도**: `RoleplayScreen.tsx`(317줄)에 상태 14개와 턴 루프·오류·힌트·레이아웃이 한 컴포넌트에 몰려 있다. ISS-011·016을 고칠 때 턴 루프를 훅(`useRoleplayLoop`)으로 분리하기를 권한다. 다른 파일은 150줄 이하이고 읽기 쉽다.
- **테스트 누락** (tester가 못 본 부분): 역할극 TTS rate, 화면 재진입 갱신, 키보드·스크롤, onError/onStopped 경로, 피드백 프롬프트의 목표 표현 포함 여부, closingPrompt 시점이 테스트되지 않았다. 컴포넌트 테스트가 모두 새로 렌더하는 방식이라 "스택에 남은 화면"을 다루지 못한다.

### 3.2 UX (폰 / 태블릿)
스크린샷이 없어 코드로 판단했다. **모든 항목이 [실기기 확인 필요]다.**
- **폰**: 역할극 입력 영역(ISS-011, S2)이 가장 위험하다. 듣기·따라 하기·복습 화면은 짧은 1칼럼이라 문제가 작다. 다만 듣기 화면은 재생 중인 줄로 자동 스크롤하지 않는다(대화가 6~8줄이라 영향 작음).
- **태블릿**: 600pt 분기(`ui.tsx:9`)를 홈·레슨 시작·듣기·따라 하기·역할극·피드백·복습·카드·진도·설정·진단 모두 같은 라우트 안에서 컴포넌트 배치만 바꾼다. 회전해도 상태가 유지되는 구조다(ADR-009 준수). 피드백 태블릿에서 교정이 0개면 1칼럼으로 떨어지는 처리(`FeedbackScreen.tsx:152`)도 적절하다. 목록 항목 터치 높이는 부족하다(ISS-020).
- **터치 영역**: `Button`·`Toggle`·`Segmented`는 minHeight 48로 충족한다. 레슨 카드는 72다. 목록형 Pressable 일부가 미달이다(ISS-020).
- **가독성**: 본문 16~20pt를 쓰고 고정 높이가 없어 글자 확대에 대응할 수 있다. `allowFontScaling`은 기본값을 유지했다. 판정은 색·글자·밑줄/취소선·접근성 라벨을 함께 쓴다(`WordDiff.tsx:14-21`, NFR-07 충족).
- **학습 흐름**: 루틴→듣기→따라 하기→역할극→피드백→마무리가 버튼으로 이어진다. 헤더 제목(ISS-012), 홈 갱신(ISS-015), 단계 사이 뒤로 가기 부재가 흐름의 완성도를 떨어뜨린다.

### 3.3 학습 콘텐츠 (영어 자연스러움, 레벨 적합성)
- **예문의 자연스러움**: 레슨 9개의 모범 대화·따라 하기 72문장·openingLine을 모두 읽었다. 교재체나 어색한 표현은 거의 없다. 특히 ADV-DAY-01("wasn't really my cup of tea", "saw the twist coming a mile away", "agree to disagree")과 ADV-BIZ-01("a bit higher than we'd budgeted for", "meet you halfway at fifty-two")은 원어민이 실제로 쓰는 말이다. 사소한 대안: BEG-TRV-01 "I'll take this small bag on the plane."은 문법상 문제없지만, 원어민은 "I'll carry this one on." 또는 "This one's a carry-on."을 더 자주 쓴다(초급 난이도를 고려하면 현행 유지 가능, ISS 아님). 대화 끝이 잘린 곳은 ISS-017에 적었다.
- **레벨 적합성**: 초급 따라 하기는 4~9단어이고 단순 현재·고정 표현이라 PRD §6 "문장당 12단어 이하"를 지킨다. 중급은 8~15단어에 이유절(because, so)이 있다. 고급은 12~18단어에 관용·완곡 표현이 들어 있다. 레벨이 올라갈수록 어휘와 문장 길이가 뚜렷하게 늘어난다. 진단 6문항은 CEFR 자기평가 원문(A1/A2·B1/B2·C1)과 맞는다. 다만 영어 원문이 길고 추상적이라 초급 사용자는 한국어 번역에 의존하게 된다(번역이 있으므로 문제 아님).
- **상황 현실성**: 화상 미팅 연결 확인("Can you hear me okay?"), 재고 없음→환불 전환, 분실물 센터의 "Items from that train usually take a few hours" 같은 장애물이 현실적이다. aiRules가 개인정보를 묻지 않도록 막는 부분([내 정보] 사용)도 잘 처리했다.
- **피드백 품질**: 서버가 결과를 계산하고, 교정을 3개까지만 두고, 지어낸 인용을 제거하는 구조는 좋다. 다만 목표 표현 누락(ISS-009)과 인용 검증의 약함(ISS-018) 때문에 PRD §5.3 우선순위가 그대로 지켜진다고 보기는 어렵다.
- **AI 튜터 프롬프트의 PRD §6 준수**: `principles.json`이 레벨별 수치(BEG 2문장·12단어, INT 40단어, ADV 60단어), recast 정책, 한국어 정책, 공통 원칙 1~9를 거의 1:1로 옮겼다. 차이는 세 가지다. ① 턴 번호가 없어 레슨별 "10턴 마무리 유도"를 지킬 수 없다(ISS-008). ② 초급 말하기 속도 0.75x가 역할극에 반영되지 않는다(ISS-010). ③ 음성 모드에서 초급 한국어 발화를 감지할 수 없다(ISS-022). 실제 출력 품질(recast 포함, 길이 준수)은 eval-live 실키 실행 전이라 확인하지 못했다(M-21).

### 3.4 요구사항 적합성 (누락·부분 구현)
| REQ | 판단 | 근거 |
|-----|------|------|
| REQ-001~004, 005, 007(듣기·따라 하기), 013, 017 | 충족 (코드 기준) | tester TC와 코드가 일치한다. 017 안내 문구의 Google 언급은 ISS-001 후속 |
| REQ-002 | 부분 | 역할극 TTS 속도가 레벨을 따르지 않는다(ISS-010). 사용자 선택을 덮어쓰는 문제는 ISS-005 |
| REQ-003, 015 | 부분 [실기기 확인 필요] | 화면 재진입 시 완료·연속일이 갱신되지 않는다(ISS-015) |
| REQ-006 | 부분 | 동치(ISS-003), contextualStrings 편향 가능성(ISS-023), 녹음 중 이동 경합(ISS-021) |
| REQ-008 | 부분 | 12턴 피드백 실패(ISS-006), 마무리 유도 시점(ISS-008), 발화 종료 후 자동 진행이 아님(ISS-016), TTS 고착(ISS-014) |
| REQ-009, 018 | 부분 [실기기 확인 필요] | 텍스트 대체 입력이 키보드에 가린다(ISS-011) |
| REQ-010 | 미확인 | 프롬프트 구성은 충족. 실제 recast 출력은 eval-live 전(M-21) |
| REQ-011 | 부분 | 대체 힌트 한국어 뜻(ISS-007) |
| REQ-012 | 부분 | 목표 표현 없이 우선순위 2) 판단(ISS-009), 인용 검증(ISS-018), '다시 말해 보기' 오류 표시(ISS-013), 한국어 설명 설정(ISS-019) |
| REQ-014 | 부분 | 빈 인식을 실패로 처리해 간격이 리셋된다(ISS-013), 홈 배지가 남는다(ISS-015) |
| REQ-016 | 부분 | 한국어 설명 끄기가 '잘한 점'에 적용되지 않는다(ISS-019) |
| REQ-019 | 충족 (코드 기준) | 오류 코드별 문구·재시도·오프라인 시작 비활성. 오프라인 상태는 화면 진입 때 한 번만 확인한다(사소함, ISS 아님) |
| NFR-02 | 부분 [실기기 확인 필요] | ISS-011, ISS-020 |
| NFR-03 | 측정 신뢰성 문제 | ISS-016 |
| NFR-07 | 부분 [실기기 확인 필요] | 헤더 영문 라우트명 가능성(ISS-012) |
| NFR-04, 05, 06, 09 | 충족 (코드 기준) | §3.1 보안. NFR-09 인터페이스 자리 확인(`proxy/src/auth.ts`, `usage.ts`, `app/src/services/entitlements.ts`, 모든 테이블 `user_id`) |
| NFR-01, 08 | 실기기 대기 | tester M-01, M-13 |

**tester가 놓친 부분 요약**: ISS-008·009·010·011·012·013·015는 모두 자동 테스트가 통과한 상태에서 남아 있는 결함이다. 대부분 (a) 테스트가 화면을 새로 렌더해 상태 잔존을 보지 못했거나, (b) 프롬프트를 "포함 여부"만 검사하고 원문 의도와 대조하지 않았기 때문이다.

## 4. 잘된 점 (유지할 것, ≥3)
1. **LLM 신뢰 경계를 서버에 둠**: `result`를 LLM 값이 아닌 조건 충족 개수로 프록시가 계산한다. 교정은 3개에서 자르고, 사용자 발화에 없는 original은 제거하고, 교정이 0개인데 대안이 없으면 502를 낸다(`proxy/src/handlers/feedback.ts:24-43`). 모델을 바꿔도 화면 계약이 흔들리지 않는다(NFR-06).
2. **보안·개인정보 기본기**: strict 스키마로 오디오·알 수 없는 필드를 차단하고, 본문 무로그, 상수 시간 토큰 비교, `observability.enabled=false`, 녹음 삭제 3지점(시작·레슨 이탈·마무리)을 갖췄다. 키가 앱에 들어갈 경로가 없다.
3. **교체 가능한 어댑터와 테스트 더블**: `LlmProvider`/`FakeProvider`, `TtsEngine`/`SttEngine`, `ContentSource`, `Entitlements`, `UsageMeter` 덕분에 실기기·실키 없이 356건을 자동 검증할 수 있었다. 상용화 연결 지점도 한곳에 모여 있다.
4. **단어 비교 엔진과 표시**: 축약형 동치, aliases 치환(긴 별칭 우선), 화면 단어 위치 보존, 동점이면 일치가 많은 정렬을 고르는 방식이 결정적이고 빠르다. 결과 표시는 색·밑줄·취소선·접근성 라벨을 함께 써서 NFR-07을 실제로 지킨다(`app/src/lib/compare/*`, `WordDiff.tsx`).
5. **콘텐츠 품질과 PRD §6의 데이터화**: 9개 레슨의 영어가 자연스럽고 레벨 차이가 뚜렷하다. 튜터 원칙이 `principles.json` 한 파일에 있어 `wrangler deploy`만으로 고칠 수 있다(무료 Apple 계정 재설치 부담 회피).
6. **TTS stop 토큰**: `DeviceTts`가 stop할 때 토큰을 올려 이후 onDone을 무시한다. 그래서 "대화 끝내기"와 재생 완료가 겹쳐도 피드백 화면으로 두 번 이동하지 않는다(`speech.ts:19-34`).

## 5. 검토하지 못한 것과 사유
- **스크린샷 기반 UX**: `loop/iter-01/screens/`가 비어 있다. ISS-011·012·014·015·020·023은 코드로 추정한 것이라 **실기기 확인이 필요하다(6건)**. 실기기에서 재현되지 않으면 orchestrator가 기각하면 된다.
- **실제 LLM 출력**: Gemini 키가 없어 eval-live를 실행하지 않았다(코드 실행도 금지). recast 품질, 길이 규칙 준수, 한글 섞임 빈도, 피드백 교정의 정확도는 M-21 이후에 리뷰해야 한다.
- **실기기 음성 동작**: iOS STT 출력 형식(숫자·축약형), `recordingOptions.outputDirectory` 경로 형식, 오디오 세션 전환은 목 기준으로만 봤다(tester M-05·06·09·10).
- **Android**: ISS-001로 범위에서 제외했다. `app.json` android 블록, `speech.ts:119` API 33 분기, `expo-build-properties` android 값은 ADR-001 r2에 따라 결함으로 세지 않았다.
- **21-lessons.md ↔ JSON 전체 대조**: tester의 content-source-match(문장 수·openingLine)를 신뢰했다. 리뷰에서는 영어 필드와 aiRules, 성공 조건 일부만 원문과 대조했다.

### ACCEPTANCE 자체 점검
- [x] 4개 관점 모두 검토. 관점마다 결함이 있어 "0건 사유"는 해당 없음. 보안 하위 항목은 0건이고 사유는 §3.1에 적음
- [x] 모든 지적에 ISS-ID·심각도·근거(파일:라인)·제안 (§2, 16건)
- [x] 잘된 점 ≥3 (§4, 6개)
- [x] frontmatter 완성, status: ready
