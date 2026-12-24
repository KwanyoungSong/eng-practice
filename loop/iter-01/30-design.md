---
doc_id: iter-01/30-design
stage: design
iteration: 1
author_agent: architect
inputs: [iter-01/20-prd, iter-01/10-research, loop/STATUS, loop/BACKLOG]
status: ready            # draft | ready | approved | rejected | blocked
next_agent: developer
issues_closed: []
issues_opened: []
updated: 2026-12-24
revision: r2 (2026-12-24, Android 제외 — 사람 결정)
---

# 30. 기술 설계

> 근거: 20-prd.md(승인본, 게이트 A 2026-12-24), 10-research.md §5 기술 선택지, loop/STATUS.md 범위.
> 표기: `[가정]` = 근거 없이 architect가 정한 값으로 §11에 모아 두었다. 버전은 2026-12-24에 `npm view`와 Expo 문서로 확인했다.
> **r2 (2026-12-24)**: 사람 결정으로 대상 플랫폼에서 Android를 뺐다. 이제 iOS(iPhone·iPad)만 대상이다. React Native·Expo 크로스플랫폼 구조는 그대로 유지한다(근거: docs/project-brief.md §4·§8, BACKLOG ISS-001). 바뀐 곳은 §11 앞의 "개정 이력"에 있다.
> 레슨 콘텐츠 원문은 planner가 병행 작성하는 `loop/iter-01/21-lessons.md`(나머지 8개)와 20-prd §5(INT-TRV-01)이다. 이 설계는 그 원문을 담을 **JSON 스키마**(§5.3)만 정한다.

## 1. 이번 반복 범위 (REQ / ISS)

| 구분 | 항목 |
|------|------|
| 기능 요구 | REQ-001 ~ REQ-019 (MVP 19개 전부, 분할 안 함 — 안 A. 안 B 판단 자료는 §11 Q1) |
| 비기능 요구 | NFR-01 ~ NFR-09 (NFR-09는 인터페이스·연결 지점만, 구현 안 함) |
| 콘텐츠 | 레슨 9개(9칸 × -01). JSON 변환은 developer TASK(TASK-007~009), 원문은 planner |
| 배정 ISS | 없음 (BACKLOG 비어 있음) |
| 범위 밖 | **Android(ISS-001, r2)**, REQ-020~027, -02 레슨 9개, 실시간 음성, 음소 발음 점수, 계정·결제 — 이 설계에서 TASK를 만들지 않고 §8 확장 포인트로만 둔다 |

### 1.1 개발 환경 현황 (2026-12-24, Bash로 확인한 사실)
| 항목 | 상태 | 영향 |
|------|------|------|
| Mac | Intel x86_64, macOS 26.5.2, RAM 16GB, 디스크 여유 159GiB | Xcode 26.x 설치 가능한 OS 버전 |
| Node / npm | v26.15.1 / 11.21.3 (`~/.local/node/bin`) | Expo SDK 58 요구(Node ≥ 22.13) 충족. PATH에 `~/.local/node/bin` 필요 |
| Xcode | **미설치** (`xcode-select -p` = CommandLineTools만, `xcodebuild` 불가) | iOS 빌드 불가 → 사람이 Xcode 26.4 이상 설치 필요 (Expo SDK 58 요구) |
| CocoaPods | 미설치 | `expo run:ios`가 설치 안내. `brew install cocoapods` 또는 gem 설치 필요 |
| watchman | 미설치 | 선택 사항 (Metro 파일 감시 성능) |
| git | 있음 | — |

r2: Android가 범위에서 빠져 Android Studio·Android SDK·adb·JDK 17은 준비 목록에서 뺐다. Android를 다시 추가하면 그때 다시 확인한다.

확인한 최신 버전(npm): expo 58.1.5, react-native 0.89.1(Expo SDK 58 문서 기준 짝은 0.88 — `create-expo-app`이 고르는 버전을 따른다), expo-router 58.1.2, expo-speech 58.0.4, expo-speech-recognition 58.2.0, expo-sqlite 58.0.20, expo-audio 58.0.12, zustand 5.1.1, wrangler 4.177.0, jest 30.5.2, vitest 5.1.2.
Expo SDK 58 문서(docs.expo.dev/versions/latest): 최소 iOS 16.4, Xcode 26.4+, Node 22.13+. (Android 쪽 값인 최소 Android 7, compileSdk 37 / targetSdk 36은 r2부터 범위 밖이고 참고로만 남긴다.)

## 2. ADR (설계 결정 기록)

### ADR-001 앱 프레임워크: React Native + Expo (SDK 58, development build)
- 맥락: NFR-01은 iPhone·iPad 2종이다(r2, ISS-001: Android 제외). 단, 나중에 Android를 다시 넣을 수 있도록 크로스플랫폼 단일 코드베이스 구조는 유지한다. 기기 내장 STT가 필요해 네이티브 모듈을 써야 한다. 무료 Apple 계정이라 EAS 클라우드 빌드 결과물은 실기기 설치 불가(10-research §5-2) → 로컬 빌드.
- 선택지: (a) React Native + Expo dev build (b) Flutter (c) 각 OS 네이티브 2벌.
- 결정: **(a)**. TypeScript, `expo-router`(파일 기반 네비게이션), Expo Go가 아니라 `npx expo prebuild` + `npx expo run:ios --device` 로컬 빌드. `app.json`의 `ios.bundleIdentifier` = `dev.personal.engpractice` `[가정]`.
- 결과·트레이드오프: TTS(`expo-speech`)는 공식 SDK이고, STT(`expo-speech-recognition`)는 커뮤니티 모듈이다. STT 모듈은 Expo SDK 버전을 따라가며 iOS의 기기 내 인식과 녹음 파일 저장을 지원한다. JS/TS 하나로 프록시(Cloudflare Workers)와 언어·도구(zod, 테스트)를 공유한다. 단점: Xcode 설치가 필수(§1.1)이고, 무료 Apple 계정은 7일마다 재설치해야 한다(D1 감수).
- **r2 — Android는 범위 밖, 구조는 유지**: Android 빌드·실기기 검증·Android 전용 설정은 이번 범위에 없다. 다만 RN+Expo를 고른 덕분에 Android를 다시 추가할 때 코드 구조를 바꿀 필요가 없다. 이 선택은 그대로 둔다. 코드에 이미 있는 Android 분기와 설정은 지우지 않는다. 쓰이지 않는 채로 남고, 검증 대상이 아니다. 트레이드오프: 단일 플랫폼만 보면 Swift 네이티브가 더 단순할 수 있다. 그래도 재추가 가능성과 이미 구현된 코드를 보고 RN+Expo를 유지한다.

### ADR-002 최소 OS 버전 (D4 미정 → `[가정]`)
- 맥락: 사람이 기기 OS 버전을 아직 알려 주지 않았다(PRD D4). 기기 내 음성 인식, 녹음 파일 저장, iOS 1분 제한이 OS 버전에 따라 다르다.
- 선택지: (a) Expo SDK 58 기본 최소치(iOS 16.4)로 설치 하한만 두고, 기능은 런타임 감지로 낮춤 (b) 최소 OS를 높게(iOS 17) 고정 (c) iOS 26 SpeechAnalyzer 전용.
- 결정: **(a) 설치 하한 = iOS·iPadOS 16.4**. 모르는 기기를 빌드 단계에서 배제하지 않기 위해서다. **기능 보장(테스트 대상) 하한 `[가정]` = iOS·iPadOS 17**. 기능 감지 규칙:
  - 기기 내 인식: iOS `supportsOnDeviceRecognition()`(expo-speech-recognition API). 불가하면 원격 인식으로 동작하고, NFR-08대로 오프라인에서 "인터넷 연결 필요"를 표시한다.
  - 녹음 파일 저장("내 목소리 듣기", REQ-006): `recordingOptions.persist`를 지원할 때만 버튼을 표시한다. iOS는 지원한다 `[가정]`. capabilities 감지는 그대로 두고, 미지원이면 버튼을 숨기고 "이 기기에서는 내 목소리 듣기를 지원하지 않아요"라고 안내한다.
  - iOS 1분 제한: REQ-018의 60초 자동 종료로 흡수한다.
- 결과·트레이드오프: 사람이 OS 버전을 알려 주면 §11 Q2에서 재확인한다. iOS 26 SpeechAnalyzer는 쓰지 않는다(모듈 지원 여부 미확인).
- **r2 — Android는 범위 밖, 구조는 유지**: Android 최소치(설치 하한 API 24, 기능 보장 API 31)와 Android 감지 분기(`isOnDeviceRecognitionAvailable`, API ≥33 persist 판정)는 설계 요구에서 뺐다. 코드에 이미 있는 Android 분기는 지우지 않아도 된다. 검증 대상이 아니고, 재추가할 때 이 ADR에 Android 하한을 다시 정한다.

### ADR-003 상태 관리·로컬 저장: zustand(화면 세션) + expo-sqlite(영구 데이터)
- 맥락: 계정 없음, 모든 학습 데이터 기기 저장(NFR-05c), 재시작 후 유지(REQ-002·015·016), "모두 삭제"(REQ-017), 상용화 시 동기화(REQ-024)를 위해 사용자 식별자 자리(NFR-09).
- 선택지: (a) AsyncStorage 키-값 JSON (b) expo-sqlite (c) WatermelonDB/Realm.
- 결정: **(b) expo-sqlite** (영구: 설정, 진도, 대화 기록, 복습 카드) + **zustand** (진행 중 세션: 현재 레슨 단계, 대화 턴 배열, 녹음 상태). 접근은 repository 계층(`app/src/data/repos/*`)으로만 한다. 모든 테이블에 `user_id`(로컬 UUID, 첫 실행 생성) 컬럼.
- 결과·트레이드오프: 복습 일정 질의(`next_review_date <= today`), 진도 집계가 SQL로 간단. 회전 시 RN은 컴포넌트를 재생성하지 않으므로 zustand 상태가 그대로 유지(NFR-02). 마이그레이션은 `PRAGMA user_version` 기반 순차 스크립트.

### ADR-004 LLM 연동: Gemini API 무료 등급, 프록시 안 `LlmProvider` 어댑터 + JSON 구조화 출력
- 맥락: NFR-04 월 0원, D2 감수(무료 등급 텍스트 학습 사용, 녹음 원본 미전송). 사람이 Gemini API 키 파일을 이미 만들었다. 피드백(REQ-012)·힌트(REQ-011)는 앱이 해석할 구조화 응답이 필요하다. NFR-06 모델 교체 용이성.
- 선택지: (a) Gemini API 무료 등급 (b) Cloudflare Workers AI Llama 3.1 8B (c) Groq 무료.
- 결정: **(a) Gemini API**를 프록시에서 REST(`POST https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent`, 헤더 `x-goog-api-key`)로 호출. SDK 대신 `fetch`(Workers 번들 크기·의존성 최소). `generationConfig.responseMimeType = "application/json"` + `responseSchema`로 JSON 강제. 모델 ID는 `wrangler.toml` 변수: `GEMINI_MODEL_TURN`(대화·힌트, 지연 우선), `GEMINI_MODEL_FEEDBACK`(교정 품질 우선). 기본값 `[가정]` = Flash-Lite 계열 / Flash 계열 최신 무료 모델 — developer가 `GET /v1beta/models`로 실제 ID를 확인해 넣는다(§11 Q4). 모든 호출은 `LlmProvider` 인터페이스(§8)를 거치고, 테스트용 `FakeProvider`를 같이 만든다.
- 결과·트레이드오프: 무료 RPM/RPD가 공식 표에 없다(10-research §7 Q2) → 상류 429는 REQ-019 "한도 초과"로 매핑. 대체 제공자(Workers AI 등)는 어댑터 자리만 두고 이번 반복에 구현하지 않는다.

### ADR-005 STT/TTS·음성 대화: 기기 내장 STT/TTS + 턴제 파이프라인
- 맥락: 음성 우선 + 무료. 실시간 음성(REQ-023)은 범위 밖. NFR-03 지연 목표. NFR-05a 녹음 원본 외부 전송 금지.
- 선택지: (a) 기기 STT → 프록시 LLM(텍스트) → 기기 TTS (b) 서버 Whisper STT (c) Gemini Live API.
- 결정: **(a)**. TTS = `expo-speech`(`Speech.speak(text, {language:'en-US', rate, voice})`, `getAvailableVoicesAsync()`에서 `en-*` 음성만 설정에 노출). 속도 매핑: 0.75x → `rate 0.75`, 1.0x → `rate 1.0` `[가정: 체감 속도는 iPhone·iPad 실기기에서 확인한 뒤 상수 조정]`. STT = `expo-speech-recognition`(`lang:'en-US'`, `interimResults:true`, 기기 내 가능 시 `requiresOnDeviceRecognition:true`, 녹음 지원 시 `recordingOptions.persist:true`). 무음 5초는 앱 타이머(마지막 interim 결과 이후 5초)로, 최대 60초는 앱 타이머로 `stop()` 호출(REQ-018). 녹음 재생은 `expo-audio`.
- 결과·트레이드오프: STT·TTS 비용·지연이 0에 가깝고 오디오는 기기 밖으로 나가지 않는다(단 원격 인식 모드에서는 Apple 음성 서버로 오디오가 갈 수 있다 → REQ-017 안내 문구에 포함). 기기마다 음색·인식 품질이 다르다. 대화 턴 지연은 대부분 LLM 왕복이다 → 턴 모델은 Flash-Lite 계열, 응답 길이 제한(§6 원칙), 스트리밍 없이 단일 응답.
- **r2 — Android는 범위 밖, 구조는 유지**: 음성 처리 분기는 iOS 기준 하나다. 원격 인식 고지는 Apple 음성 서버만 적는다(Google 언급 제거). `TtsEngine`/`SttEngine` 어댑터(§8)는 플랫폼 중립 인터페이스로 그대로 두므로 Android를 재추가해도 화면 코드는 바뀌지 않는다.

### ADR-006 백엔드: Cloudflare Workers(Free) 무상태 프록시
- 맥락: 키는 앱 번들 금지(NFR-04). 서버는 대화 텍스트를 저장·로그하지 않는다(NFR-05d). 무료.
- 선택지: (a) Cloudflare Workers Free (b) Firebase Functions(Blaze 요금제 필요) (c) 집 PC 서버.
- 결정: **(a)**. `proxy/` 폴더, TypeScript, `wrangler deploy`. 키는 `wrangler secret put GEMINI_API_KEY`로만 넣고, 로컬 개발은 `proxy/.dev.vars`(gitignore에 추가). **무상태**: 대화 이력은 매 요청에 앱이 보낸다(최대 12턴, 수 KB). 앱 식별: 헤더 `X-App-Token`(Worker secret `APP_TOKEN`과 비교, 앱은 빌드 시 `app/.env`의 `EXPO_PUBLIC_APP_TOKEN`으로 주입). `console.log`에 요청 본문 금지(테스트로 검증), Workers Logs/observability 끔.
- 결과·트레이드오프: `APP_TOKEN`은 앱 번들에 들어가므로 비밀이 아니다 — AI 키 노출은 막지만 URL 남용은 완전히 막지 못한다. 개인용이라 감수하고, 토큰 교체(재빌드)로 대응. 사용량 한도는 §8 `UsageMeter` 자리만.

### ADR-007 콘텐츠 저장 형식: 앱 번들 JSON(레슨·진단·루틴) + 프록시 번들 JSON/TS(튜터 원칙·프롬프트)
- 맥락: NFR-06 레슨·§6 원칙을 코드와 분리. REQ-027(이후) "코드 변경 없이 레슨 추가". 무료 Apple 계정은 재설치가 번거로워 프롬프트 수정은 앱 재빌드 없이 되면 좋다.
- 선택지: (a) 앱 번들 JSON (b) 원격 CMS/서버에서 내려받기 (c) SQLite 시드.
- 결정: **(a) 레슨은 `app/content/lessons/{LESSON_ID}.json` 1파일 1레슨**, 목록은 `app/content/index.json`(레슨 ID 배열). 진단 문항 `app/content/diagnosis.json`, 루틴 배분 `app/content/routine.json`. 스키마는 zod(`app/src/content/schema.ts`)로 정의하고 `npm run validate:content`와 단위 테스트로 검사. **튜터 원칙(PRD §6)과 프롬프트 템플릿은 프록시 쪽** `proxy/src/prompts/`(§7) — `wrangler deploy`만으로 바뀐다. 앱은 레슨의 시나리오 필드를 요청에 실어 보낸다(프록시는 레슨 파일을 갖지 않음).
- 결과·트레이드오프: 오프라인에서 듣기·따라 하기가 동작(NFR-08). 레슨 추가는 이번 반복에선 JSON 추가 + 재빌드(원격 배포는 REQ-027 시점에 (b)로 확장 — `ContentSource` 인터페이스 자리, §8).

### ADR-008 따라 하기·복습 판정: 앱 내 단어 정렬 비교 (순수 TS)
- 맥락: REQ-006·012(다시 말해 보기)·014 모두 "인식 결과 vs 목표 문장 단어 일치율". 2초 이내(NFR-03), 오프라인.
- 선택지: (a) 앱 내 단어 단위 편집 거리 정렬 (b) LLM 판정 (c) 발음 평가 API.
- 결정: **(a)** `app/src/lib/compare/`. 정규화: 소문자, 문장부호 제거, 축약형 동치표(`isn't`=`is not` 등, `[가정]`), 레슨 항목별 `aliases`(예: `"512": ["five twelve","five one two","five hundred twelve","five hundred and twelve"]`), 숫자는 alias가 없으면 그대로 토큰. 정렬은 단어 단위 Levenshtein 역추적 → 각 목표 단어 `match | substituted | missing`, 인식 쪽 `extra`. 일치율 = match 수 / 목표 단어 수 × 100(반올림). 판정: ≥80 `pass`, 60–79 `almost`, <60 `retry` (PRD §5.3, 상수 `THRESHOLDS`로 한곳에).
- 결과·트레이드오프: 결정적·테스트 가능. 발음 자체가 아니라 "인식된 단어" 평가임을 화면 문구로 밝힌다.

### ADR-009 네비게이션·반응형 레이아웃
- 맥락: NFR-02 폰(iPhone) 1칼럼 / 태블릿(iPad, 짧은 변 ≥ 600pt) 2칸, 회전 시 상태 유지.
- 결정: `expo-router` Stack + 홈 화면 내부 상황 탭(세그먼트). 훅 `useLayout()` = `Math.min(width,height) >= 600 ? 'tablet' : 'phone'`(`useWindowDimensions`). 2칸은 같은 라우트 안에서 컴포넌트 배치만 바꾼다(라우트를 분기하지 않음 → 회전 시 상태 유지). `app.json` `orientation: "default"`, iOS `requireFullScreen: false`.
- 결과·트레이드오프: 태블릿 전용 라우트가 없어 테스트가 단순. 폰 가로 모드는 1칼럼 유지.

## 3. 시스템 구성도

```mermaid
flowchart LR
  subgraph Device[기기: iPhone / iPad]
    UI[화면 expo-router] --> Store[zustand 세션 상태]
    UI --> Speech[SpeechService<br/>expo-speech TTS / expo-speech-recognition STT]
    UI --> Cmp[compare·srs·routine lib<br/>순수 TS]
    Store --> Repo[Repositories] --> DB[(expo-sqlite)]
    UI --> Content[[번들 JSON<br/>lessons·diagnosis·routine]]
    UI --> Api[TutorApiClient]
    Speech -. 녹음 파일 캐시<br/>레슨 나가면 삭제 .-> Cache[(cacheDirectory)]
  end
  Api -- HTTPS JSON 텍스트만<br/>X-App-Token --> Proxy
  subgraph CF[Cloudflare Workers Free]
    Proxy[Router·검증·오류 매핑] --> Prompt[PromptBuilder<br/>principles.json + templates]
    Proxy --> Meter[UsageMeter 자리 no-op]
    Prompt --> Adapter[LlmProvider]
    Adapter --> Gemini[GeminiProvider]
  end
  Gemini -- generateContent JSON --> GAPI[Gemini API 무료 등급]
  Speech -. 원격 인식 모드일 때만 OS가 처리 .-> OSsrv[Apple 음성 서버]
```

**대화 턴 데이터 흐름 (REQ-008~010, NFR-03)**
```mermaid
sequenceDiagram
  participant U as 사용자
  participant A as 앱(S08)
  participant S as 기기 STT/TTS
  participant P as 프록시
  participant G as Gemini
  A->>S: TTS(openingLine) + 자막
  U->>S: 말하기 (5초 무음/60초 최대 → stop)
  S-->>A: final transcript (빈 값이면 "다시 말해 주세요", 전송 안 함)
  A->>A: 자막 표시, "고치기" 가능 (3초 지나면 "생각 중")
  A->>P: POST /v1/chat/turn {scenario, level, history, userText, turnIndex}
  P->>G: system prompt(§6 원칙+시나리오) + history
  G-->>P: {reply, shouldEnd, clarification, sayThis}
  P-->>A: 200 JSON (또는 오류 코드 §6)
  A->>S: TTS(reply) + 자막(설정)
  Note over A: turnIndex = maxTurns 또는 shouldEnd 또는 "대화 끝내기" → POST /v1/feedback → S09
```

**피드백·복습 흐름**: S09가 `/v1/feedback` 결과를 `feedback`·`correction` 테이블에 저장 → 레슨 종료(S16) 시 교정 + 따라 하기 `almost|retry` 최종 판정 문장 → `review_card` 생성(중복 키 = 정규화된 영어 문장) → `next_review_date = 내일` → 홈 배지·루틴 1단계에서 복습.

## 4. 화면 목록과 네비게이션

라우트(expo-router, `app/src/app/` 아래) — 첫 실행 게이트: `settings.onboarded=false`면 `/onboarding`으로 리다이렉트.

```
/onboarding            S01 → /diagnosis 또는 /level
/diagnosis             S02 → /level?recommended=INT
/level                 S03 → /(home)
/                      S04 홈 (상황 탭)
/lesson/[id]           S05 레슨 시작·루틴  → 단계별 push
/lesson/[id]/listen    S06
/lesson/[id]/shadow    S07
/lesson/[id]/roleplay  S08
/lesson/[id]/feedback  S09
/lesson/[id]/done      S16
/review                S10 (쿼리 ?from=routine 이면 끝나고 /lesson/[id]/listen)
/review/cards          S11
/progress              S12
/progress/conversation/[cid]  S13
/settings              S14
(모달) mic-permission  S15 — 따라 하기·대화·복습 진입 시 권한 상태에 따라 표시
```

| 화면 ID | 이름 | 관련 REQ | 폰 레이아웃 | 태블릿 레이아웃 |
|---------|------|---------|-----------|---------------|
| S01 | 시작·개인정보 안내 | REQ-017, NFR-05e | 1칼럼: 앱 소개 → 데이터 안내 문구(녹음은 기기에만 잠시, AI엔 텍스트만, 무료 AI는 텍스트를 개선에 쓸 수 있음, 원격 인식 시 OS 음성 서버) → "확인" → 마이크 권한 요청 → "레벨 진단 / 건너뛰기" | 같은 내용, 가운데 최대 폭 640 카드 |
| S02 | 레벨 진단 (6문항) | REQ-001 | 1문항씩 카드(한국어 + 영어 원문), "할 수 있다/어렵다" → 결과: 추천 레벨 + 근거 can-do + "이 레벨로 시작"/"다른 레벨 선택" | 왼쪽 문항 목록 진행표 / 오른쪽 현재 문항 |
| S03 | 레벨 선택 | REQ-002 | 레벨 카드 3개(CEFR, 설명), 추천 표시 | 카드 3개 가로 배치 |
| S04 | 홈 (상황·레슨 목록) | REQ-003, REQ-014(복습 배지), REQ-019(오프라인 배지) | 상단: 현재 레벨·연속 학습일·"오늘 복습 N개" 버튼 / 상황 세그먼트 3개 / 레슨 카드 목록(제목·장면 한 줄·완료 체크) / 하단 탭 없음, 헤더 아이콘(진도·설정) | 2칸: 왼쪽 상황+레슨 목록, 오른쪽 선택 레슨 상세(S05 요약 + "시작") |
| S05 | 레슨 시작·오늘의 루틴 | REQ-004 | 6단계 목록(시간, "왜 이 방법인가" 한 줄, 근거 방법명), 복습 0개면 1단계 "건너뜀" 표시, "시작" | 왼쪽 단계 목록 / 오른쪽 목표 표현 5개 + 장면 설명 |
| S06 | 모범 대화 듣기 | REQ-005, 007 | 대화 줄 목록(화자, 영어, 한국어 뜻 토글), 재생/정지, 현재 줄 강조, 줄 탭 = 그 줄만 재생, 자막 끄기(영어 가림), 속도 0.75x/1.0x, "다음 단계" | 왼쪽 대화 / 오른쪽 목표 표현·한국어 뜻 패널 |
| S07 | 따라 하기 | REQ-006, 007, 018 | 문장 카드 1/8: 영어·한국어 뜻·포인트 → 듣기 → 마이크(녹음 중 파형/타이머) → 결과(일치율 %, 단어 색+밑줄, 판정 글자 "통과/다시 해 보기 권장/다시 해 보기", 제안) → 내 목소리 듣기 / 원어민 다시 듣기 / 재시도 / 다음 | 왼쪽 8문장 목록(최고 점수·판정) / 오른쪽 현재 문장 카드 |
| S08 | AI 역할극 | REQ-008, 009, 010, 011, 018, 019 | 상단 고정: 사용자 목표(한국어, 접기 가능) + 턴 n/12 / 가운데 자막 말풍선(AI 자막 토글, 숨김 시 "자막 보기") / 사용자 인식 문장 + "고치기" / 하단: 마이크 버튼, 키보드 전환, 힌트, 대화 끝내기 / 상태 배너(생각 중·오류·한도·오프라인) | 2칸: 왼쪽 대화 자막 / 오른쪽 목표 체크리스트·힌트 패널·입력 방식 |
| S09 | 대화 후 피드백 | REQ-012, 013 | 진행 표시(≤10초) → 결과 배지(성공/거의 성공/다시 도전 권장) → 성공 조건 C1~Cn 달성 여부+인용 → 잘한 점 1 → 교정 카드 0~3(원문/고친 문장/자연스러운 표현/한국어 설명, "다시 말해 보기") → 교정 0개면 안내+대안 표현 | 2칸: 왼쪽 결과·조건·교정 목록 / 오른쪽 선택 교정 상세 + 다시 말해 보기 |
| S10 | 복습 세션 | REQ-014 | 카드 앞(한국어 뜻+상황) → "들어 보기"(선택) → 말하기 → 단어 비교 결과 → 다음 복습일 표시 → 다음 카드 | 왼쪽 오늘 카드 목록 / 오른쪽 현재 카드 |
| S11 | 복습 카드 목록 | REQ-013 | 카드 목록(영어·출처 레슨·생성일·다음 복습일), 스와이프/버튼 삭제(확인) | 2칸 목록+상세 |
| S12 | 학습 기록·진도 | REQ-015 | 3×3 매트릭스(칸별 완료 수/레슨 수), 연속 학습일, 누적 학습 시간, 최근 대화 목록 | 왼쪽 매트릭스·통계 / 오른쪽 최근 대화 목록 |
| S13 | 대화 기록 상세 | REQ-015 | 자막 전체 + 그 대화의 피드백(S09 읽기 전용) | 왼쪽 자막 / 오른쪽 피드백 |
| S14 | 설정 | REQ-016, 017, 002 | 레벨, TTS 음성(목록+미리 듣기), 기본 속도, 자막 기본값, 한국어 설명(켜기/끄기), 입력 방식(음성/텍스트), 데이터 안내 다시 보기, 내 데이터 모두 삭제(2단계 확인) | 왼쪽 항목 그룹 / 오른쪽 상세 |
| S15 | 마이크·음성 인식 안내 (모달) | REQ-018 | 원인별 문구: 권한 거부(이유 + "설정 열기" `Linking.openSettings()`) / 기기 인식 미지원(텍스트 입력 안내) / 오프라인+원격 인식("인터넷 연결 필요"). 대화에서는 "텍스트로 계속" 버튼 | 같은 모달, 최대 폭 520 |
| S16 | 마무리 | REQ-004(6단계), 013, 015 | 오늘 학습 요약, 새 복습 카드 N개와 다음 복습일, 홈으로 | 같은 내용, 2열 요약 |

공통: 터치 영역 ≥ 44pt(r2: Android 48dp 기준 삭제, 코드에 48을 쓰고 있으면 그대로 두어도 된다 — 44pt 이상이므로), 글자 크기 확대 대응(`allowFontScaling` 기본 유지, 고정 높이 금지), 판정은 색 + 글자 병행(NFR-07), 모든 UI 문자열은 `app/src/i18n/ko.ts` 한곳(NFR-07).

## 5. 데이터 모델 / 콘텐츠 스키마

### 5.1 엔터티 개요
| 엔터티 | 저장 위치 | 설명 |
|--------|----------|------|
| Level | 상수 (`BEG`,`INT`,`ADV`) | CEFR 표시, 기본 TTS 속도(BEG 0.75, INT·ADV 1.0), 한국어 설명 기본(BEG·INT 켜짐, ADV 끔) |
| Situation | 상수 (`BIZ`,`DAY`,`TRV`) | 한국어 이름 |
| Lesson | 번들 JSON (§5.3) | 레슨 콘텐츠 |
| DiagnosisItem, RoutinePlan | 번들 JSON (§5.4) | 진단 6문항, 레벨별 루틴 배분 |
| User | SQLite `app_user` | 로컬 UUID (NFR-09 식별자 자리) |
| Settings | SQLite `setting` (key-value) | 레벨, 음성, 속도, 자막, 한국어, 입력 방식, onboarded |
| Progress | SQLite `lesson_progress`, `shadow_attempt`, `study_day` | 완료, 최고 점수, 학습일·시간 |
| Conversation / Utterance | SQLite `conversation`, `utterance` | 대화 1회와 턴별 발화(텍스트만) |
| Feedback / Correction | SQLite `feedback`, `correction` | 대화 후 피드백 |
| ReviewCard | SQLite `review_card` | 복습 카드·SRS 상태 |

### 5.2 SQLite 스키마 (v1, `app/src/data/migrations/001_init.sql`)
```sql
CREATE TABLE app_user (id TEXT PRIMARY KEY, created_at TEXT NOT NULL);
CREATE TABLE setting (user_id TEXT NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY (user_id, key));
-- keys: level(BEG|INT|ADV), ttsVoiceId, ttsRate(0.75|1.0), subtitlesDefault(on|off),
--       koreanHelp(on|off), inputMode(voice|text), onboarded(true|false), privacyNoticeVersion
CREATE TABLE lesson_progress (user_id TEXT NOT NULL, lesson_id TEXT NOT NULL, status TEXT NOT NULL, -- not_started|in_progress|completed
  completed_count INTEGER NOT NULL DEFAULT 0, last_completed_at TEXT, PRIMARY KEY (user_id, lesson_id));
CREATE TABLE shadow_attempt (user_id TEXT NOT NULL, lesson_id TEXT NOT NULL, item_index INTEGER NOT NULL,
  best_score INTEGER NOT NULL, last_score INTEGER NOT NULL, last_verdict TEXT NOT NULL, -- pass|almost|retry
  updated_at TEXT NOT NULL, PRIMARY KEY (user_id, lesson_id, item_index));
CREATE TABLE study_day (user_id TEXT NOT NULL, day TEXT NOT NULL, -- YYYY-MM-DD 기기 로컬 날짜
  seconds INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, day));
CREATE TABLE conversation (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, lesson_id TEXT NOT NULL, level TEXT NOT NULL,
  started_at TEXT NOT NULL, ended_at TEXT, end_reason TEXT, -- user_end|max_turns|ai_end|error
  turn_count INTEGER NOT NULL DEFAULT 0, hints_used INTEGER NOT NULL DEFAULT 0);
CREATE TABLE utterance (id TEXT PRIMARY KEY, conversation_id TEXT NOT NULL REFERENCES conversation(id) ON DELETE CASCADE,
  seq INTEGER NOT NULL, speaker TEXT NOT NULL, -- ai|user
  text TEXT NOT NULL, input_mode TEXT, -- voice|text|edited (user만)
  stt_raw TEXT, created_at TEXT NOT NULL);
CREATE TABLE feedback (conversation_id TEXT PRIMARY KEY REFERENCES conversation(id) ON DELETE CASCADE,
  result TEXT NOT NULL, -- success|almost|retry
  criteria_json TEXT NOT NULL, good_point_json TEXT NOT NULL, no_correction_alt_json TEXT, created_at TEXT NOT NULL);
CREATE TABLE correction (id TEXT PRIMARY KEY, conversation_id TEXT NOT NULL REFERENCES conversation(id) ON DELETE CASCADE,
  ord INTEGER NOT NULL, original TEXT NOT NULL, corrected TEXT NOT NULL, natural TEXT NOT NULL, explanation_ko TEXT NOT NULL,
  retry_best_score INTEGER);
CREATE TABLE review_card (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, dedupe_key TEXT NOT NULL, -- 정규화된 en
  front_ko TEXT NOT NULL, context_ko TEXT NOT NULL, back_en TEXT NOT NULL,
  source_type TEXT NOT NULL, -- correction|shadowing
  source_lesson_id TEXT NOT NULL, created_at TEXT NOT NULL,
  interval_step INTEGER NOT NULL DEFAULT 0, -- 0..4 ↔ 1,3,7,14,30일
  next_review_date TEXT NOT NULL, last_result TEXT, UNIQUE (user_id, dedupe_key));
```
- 복습 카드 앞면(REQ-013): 교정 출처 = `front_ko` 교정의 한국어 뜻 `[가정: LLM이 corrections[].meaningKo로 생성]`, 따라 하기 출처 = 레슨 `shadowing[i].ko`; `context_ko` = 레슨 제목·장면 한 줄. 뒷면 = 교정은 `corrected`(없으면 `natural`), 따라 하기는 `shadowing[i].en`. 음성은 TTS로 재생(파일 저장 안 함).
- SRS(`app/src/lib/srs.ts`): `INTERVALS = [1,3,7,14,30]`. 성공(일치율 ≥80) → `interval_step = min(step+1, 4)`, `next = today + INTERVALS[step]`; 실패 → `step = 0`, `next = 내일`. 생성 시 `step=0`, `next=내일`. 30일 단계에서 성공하면 30일 유지 `[가정]`.
- 레슨 완료 정의 `[가정]`: 역할극 후 피드백(S09)이 표시되면 `completed`. 학습 시간: 레슨 화면 진입~이탈 시간(앱 백그라운드 시간 제외)을 `study_day.seconds`에 더함. 연속 학습일 = 오늘(또는 어제)부터 거꾸로 연속된 `study_day` 수.
- 녹음 파일: DB에 저장하지 않음. 경로는 zustand 세션에만, 레슨 라우트 이탈(`useEffect` cleanup)과 앱 시작 시 `cacheDirectory/recordings/` 전체 삭제(NFR-05b).
- "내 데이터 모두 삭제"(REQ-017): 트랜잭션으로 모든 테이블 `DELETE`, `app_user` 재생성, 녹음 폴더 삭제, zustand 초기화 → `/onboarding`.

### 5.3 레슨 콘텐츠 JSON 스키마 (`app/content/lessons/{id}.json`, schemaVersion 1)
PRD §5 INT-TRV-01의 모든 구성(모범 대화 표, 따라 하기 8문장 표, 시나리오 표 5항목, 성공 조건 C1~C4·판정·턴 규칙, AI 진행 규칙)과 §4.1 목표 표현 5개를 담는다. TypeScript 표기(zod로 동일하게 구현):

```ts
type LessonId = `${'BEG'|'INT'|'ADV'}-${'BIZ'|'DAY'|'TRV'}-${string}`; // 정규식 ^(BEG|INT|ADV)-(BIZ|DAY|TRV)-\d{2}$

interface Lesson {
  schemaVersion: 1;
  id: LessonId;                       // 파일명과 같아야 함, level·situation 접두와 일치해야 함
  level: 'BEG' | 'INT' | 'ADV';
  cefr: string;                       // 예 "B1"
  situation: 'BIZ' | 'DAY' | 'TRV';
  title: { ko: string };              // "호텔 방 문제 해결"
  sceneKo: string;                    // 장면 한 줄~두 줄 (목록·S05 표시)
  personaNote?: string;               // 예 "페르소나 P1의 출장 장면" (화면 미표시, 작성 메모)
  targetExpressions: Array<{ en: string; ko?: string }>;  // 정확히 5개 (§4.1)
  modelDialogue: Array<{              // 4~8줄 (REQ-005)
    speaker: string;                  // 화면 표시 이름 "Clerk"
    role: 'ai' | 'user';              // 역할극에서 AI 쪽/사용자 쪽 화자 구분
    en: string;
    ko: string;
  }>;
  shadowing: Array<{                  // 정확히 8개 (REQ-006)
    en: string;
    ko: string;
    tipKo: string;                    // "포인트 (화면 표시)"
    aliases?: Record<string, string[]>; // 비교 시 동치 표기 {"512": ["five twelve", ...]}
    splitAt?: number;                 // <60% 시 "앞/뒤 두 덩어리" 분할 단어 위치 (없으면 단어 수/2)
  }>;
  scenario: {
    aiRole: {
      name: string;                   // "Sam"
      descriptionKo: string;          // PRD 표의 AI 역할 원문(한국어) — 화면 미표시, 프롬프트에 그대로 투입
      descriptionEn?: string;         // 있으면 프롬프트에 우선 사용 [가정: 영어 지시가 역할 유지에 유리]
    };
    userGoalKo: string;               // 화면 상단 표시 원문
    goalStepsKo: string[];            // ①~④ 분해 (태블릿 체크리스트, 접은 목표 표시)
    setting?: string;                 // 예 "phone call" — 장면 제약 (전화/대면)
    openingLine: string;              // AI 시작 대사 (앱이 바로 TTS, LLM 호출 없음)
    successCriteria: Array<{          // 2~6개, 보통 4개
      id: string;                     // "C1".."C6"
      descriptionKo: string;          // 피드백 화면 표시
      checkForAi: string;             // 판정 기준(영어 또는 한국어) — 프롬프트 투입
      examples?: string[];            // 허용 형태 예 ["Would it be possible…", "Could I…", "Can I…"]
    }>;
    judgement: {                      // 달성 개수 → 결과
      successMin: number;             // 4 (= 전부)
      almostMin: number;              // 3
    };                                // 그 아래 = retry "다시 도전 권장"
    maxTurns: number;                 // 기본 12 (REQ-008)
    closingPrompt: string;            // 최대 턴 도달 시 AI 마무리 유도 대사 "Is there anything else I can help you with?"
    aiRules: string[];                // "AI 진행 규칙" 항목별 (첫 요청엔 maintenance 제안, 문제 1개만 말하면 … 등)
  };
  routineOverride?: Partial<Record<RoutineStepId, number>>; // 레슨별 분 단위 조정 (없으면 routine.json)
}
type RoutineStepId = 'review' | 'listen' | 'shadow' | 'roleplay' | 'feedback' | 'wrapup';
```

검증 규칙(`validate:content`): 스키마 통과, `id`=파일명, `index.json`의 모든 ID에 파일 존재, 9칸(3레벨×3상황) 각각 ≥1개, `shadowing` 8개, `targetExpressions` 5개, `modelDialogue` 4~8줄, `successCriteria.id` 중복 없음, `judgement.successMin ≤ successCriteria.length`, `almostMin < successMin`, 영어 필드에 한글 없음(`/[가-힣]/` 금지: `en`, `openingLine`, `closingPrompt`, `speaker`).

축약 예시(INT-TRV-01 — 전체 값은 TASK-007에서 PRD §5 원문 그대로 채움):
```json
{
  "schemaVersion": 1,
  "id": "INT-TRV-01",
  "level": "INT",
  "cefr": "B1",
  "situation": "TRV",
  "title": { "ko": "호텔 방 문제 해결" },
  "sceneKo": "체크인 후 방 에어컨이 고장 나고 엘리베이터 옆이라 시끄럽다. 프런트에 전화해 문제를 설명하고 방을 바꿔 달라고 한다",
  "targetExpressions": [
    { "en": "There's a problem with my room." },
    { "en": "The air conditioner isn't working." },
    { "en": "Would it be possible to switch rooms?" },
    { "en": "It's pretty noisy at night." },
    { "en": "I'd really appreciate it." }
  ],
  "modelDialogue": [
    { "speaker": "Clerk", "role": "ai", "en": "Front desk, this is Sam. How can I help you?", "ko": "프런트입니다, 샘입니다. 무엇을 도와드릴까요?" },
    { "speaker": "Guest", "role": "user", "en": "Hi, I'm in room 512, and there's a problem with my room. The air conditioner isn't working.", "ko": "안녕하세요, 512호인데요, 방에 문제가 있어요. 에어컨이 안 돼요." }
  ],
  "shadowing": [
    { "en": "Hi, I'm in room 512, and there's a problem with my room.", "ko": "안녕하세요, 512호인데요, 방에 문제가 있어요.", "tipKo": "방 번호는 \"five twelve\"로 읽기",
      "aliases": { "512": ["five twelve", "five one two", "five hundred twelve", "five hundred and twelve"] } }
  ],
  "scenario": {
    "aiRole": { "name": "Sam", "descriptionKo": "중급 규모 시내 호텔의 프런트 직원 Sam. 친절하고 침착하다. … 전화 통화 상황이다" },
    "userGoalKo": "프런트에 전화해 ① 방 번호를 말하고 ② 에어컨 고장과 소음 문제를 설명하고 ③ 오늘 밤 방을 바꿔 달라고 정중히 요청해서 ④ 해결책에 합의하고 인사로 마무리하세요",
    "goalStepsKo": ["방 번호 말하기", "에어컨 고장과 소음 설명하기", "방 교체 정중히 요청하기", "해결책 합의하고 인사하기"],
    "setting": "phone call",
    "openingLine": "Good evening, front desk. This is Sam speaking. How can I help you?",
    "successCriteria": [
      { "id": "C1", "descriptionKo": "방 번호(또는 이름)를 말함", "checkForAi": "User states their room number or name." },
      { "id": "C2", "descriptionKo": "문제 2개(에어컨, 소음) 모두 설명 — 1개 이상은 이유·상황 포함", "checkForAi": "User explains BOTH the broken air conditioner AND the noise; at least one with a reason or situation." },
      { "id": "C3", "descriptionKo": "방 교체를 요청 형태로 말함", "checkForAi": "User asks to change rooms using a request form.", "examples": ["Would it be possible…", "Could I…", "Can I…"] },
      { "id": "C4", "descriptionKo": "제안된 방·대안을 수락·조건 확인하고 감사 인사로 마무리", "checkForAi": "User accepts or checks conditions of the offered room/alternative and closes with thanks." }
    ],
    "judgement": { "successMin": 4, "almostMin": 3 },
    "maxTurns": 12,
    "closingPrompt": "Is there anything else I can help you with?",
    "aiRules": [
      "On the user's first request, offer to send maintenance instead (give the user one chance to push back).",
      "If the user mentions only one problem, ask \"Is everything else okay with the room?\" to draw out the second.",
      "If the user explains the noise and politely asks, offer a slightly smaller room on the ninth floor; if declined, offer a bigger room tomorrow morning.",
      "Answer off-topic questions briefly in role and return to the scene."
    ]
  }
}
```
`descriptionKo`, `aiRules`는 21-lessons.md 원문이 한국어면 한국어 그대로 넣어도 된다(프롬프트가 언어 무관하게 투입). 원문에 없는 필드(`goalStepsKo`, `checkForAi`, `aliases`, `setting`)는 developer가 원문에서 기계적으로 분해하고, 해석이 필요한 경우 dev-report에 기록해 planner 확인을 받는다.

### 5.4 기타 번들 콘텐츠
- `app/content/diagnosis.json`: `{ schemaVersion:1, items: [{ id:"D1", level:"BEG", en:"I can ask and answer simple questions…", ko:"…" } ×6 (레벨당 2)] }`. 문항 원문 = 10-research §2 can-do 인용(CEFR 자기평가표). 채점 `[가정]` ("할 수 있다" 개수 기준): BEG<2 또는 INT=0 → **BEG** / BEG=2·INT≥1이고 (INT<2 또는 ADV=0) → **INT** / BEG=2·INT=2·ADV≥1 → **ADV**. 즉 아래 레벨을 모두 할 수 있고 그 레벨을 1개 이상 할 수 있는 가장 높은 레벨. 순수 함수 `recommendLevel(answers)`, 근거 문장 = 추천 레벨의 "할 수 있다" 답 문항(없으면 그 레벨 첫 문항).
- `app/content/routine.json`: 레벨별 단계 분(합 15), `[가정]`: BEG review2/listen3/shadow4/roleplay3/feedback2/wrapup1, INT 2/2/3/5/2/1(10-research §6), ADV 2/2/1/7/2/1. 단계별 `whyKo`와 `methodName`(예: shadow → "쉐도잉·ASR 피드백 (M7·M6)").

## 6. API 계약 (프록시)

공통: 기본 URL = `EXPO_PUBLIC_PROXY_URL`(예 `https://eng-tutor-proxy.<account>.workers.dev`), `Content-Type: application/json`, 헤더 `X-App-Token: <token>`, `X-Client-Version: 1`. 요청 최대 32KB, 문자열 필드 최대 길이: userText 500자, history 24개(12턴×2). 응답은 항상 JSON. 오류 형식: `{ "error": { "code": "QUOTA_EXCEEDED", "message": "…", "retryable": false } }`. 프록시는 본문을 로그하지 않는다(상태 코드·경로·지연 ms만 허용).

| 메서드 | 경로 | 요청 | 응답 | 오류 |
|--------|------|------|------|------|
| GET | `/v1/health` | — | `200 {"ok":true,"version":"1"}` (상류 호출 없음) | 401 |
| POST | `/v1/chat/turn` | `{lessonId, level, scenario, history, userText, turnIndex}` | `200 {reply, shouldEnd, clarification, sayThis}` | 400, 401, 413, 429, 502, 504, 500 |
| POST | `/v1/chat/hint` | `{lessonId, level, koreanHelp, scenario, targetExpressions, history}` | `200 {hints:[{en, ko}] (1~2)}` | 400, 401, 429, 502, 504 |
| POST | `/v1/feedback` | `{lessonId, level, scenario, history, hintsUsed}` | `200 {criteria, result, goodPoint, corrections, noCorrectionAlternative}` | 400, 401, 413, 429, 502, 504 |

**공통 요청 필드**
```jsonc
"scenario": {            // 레슨 JSON scenario에서 그대로 (aiRole, userGoalKo, setting, openingLine,
                          //  successCriteria, judgement, maxTurns, closingPrompt, aiRules)
}
"history": [             // openingLine 포함, 시간순
  { "speaker": "ai",   "text": "Good evening, front desk. This is Sam speaking. How can I help you?" },
  { "speaker": "user", "text": "Hi, I'm in room 512. I want change room." }
]
```

**POST /v1/chat/turn 예시**
```json
// 요청
{ "lessonId": "INT-TRV-01", "level": "INT", "scenario": { "...": "..." },
  "history": [ { "speaker": "ai", "text": "Good evening, front desk. This is Sam speaking. How can I help you?" } ],
  "userText": "Hi, I'm in room 512. I want change room.", "turnIndex": 1 }
// 응답 200
{ "reply": "You'd like to change rooms? I'm sorry to hear that. May I ask what the problem is with your room?",
  "shouldEnd": false, "clarification": false, "sayThis": null }
```
- `turnIndex`: 1부터, 이번 사용자 발화의 턴 번호. `turnIndex >= scenario.maxTurns`면 프롬프트에 "이번 응답으로 closingPrompt를 써서 마무리" 지시를 추가하고, 앱은 응답 재생 후 대화를 끝낸다.
- `shouldEnd`: 성공 조건을 모두 채우고 AI가 작별 인사를 했을 때 true(공통 원칙 8).
- `clarification`: AI가 되묻기 응답을 했으면 true — 앱은 2회 연속이면 "텍스트로 입력해 보세요" 배너(공통 원칙 5).
- `sayThis`: 사용자가 한국어로 말했고 level=BEG일 때 "이렇게 말해 보세요" 영어 문장 1개, 그 외 null. `reply`는 항상 영어(프록시가 `/[가-힣]/` 포함 시 1회 재시도, 그래도 포함이면 한글 제거하지 않고 502 `UPSTREAM_BAD_OUTPUT`).

**POST /v1/chat/hint 응답 예시**
```json
{ "hints": [ { "en": "Would it be possible to switch rooms?", "ko": "방을 바꿀 수 있을까요?" } ] }
```
`koreanHelp=false`면 `ko` 생략. 앱은 hint 실패 시 레슨 `targetExpressions` 중 아직 안 쓴 2개를 오프라인 대체로 보여 준다(REQ-011, 019).

**POST /v1/feedback 응답 예시**
```json
{ "criteria": [
    { "id": "C1", "met": true,  "quote": "Hi, I'm in room 512." },
    { "id": "C2", "met": false, "quote": null },
    { "id": "C3", "met": true,  "quote": "I want change room." },
    { "id": "C4", "met": true,  "quote": "That's fine. Thank you so much." } ],
  "result": "almost",
  "goodPoint": { "quote": "That's fine. Thank you so much.", "explanationKo": "제안을 수락하며 감사 인사로 자연스럽게 마무리했어요." },
  "corrections": [
    { "original": "I want change room.", "corrected": "I want to change rooms.",
      "natural": "Would it be possible to switch rooms?", "meaningKo": "방을 바꿀 수 있을까요?",
      "explanationKo": "want 뒤에는 to + 동사, 방을 바꿀 땐 rooms(복수). 호텔 직원에게는 요청형이 더 정중해요" } ],
  "noCorrectionAlternative": null }
```
프록시 후처리(결정적, 테스트 대상): `result`는 LLM 값이 아니라 `criteria.met` 개수와 `scenario.judgement`로 프록시가 계산. `corrections`는 최대 3개로 자름, `original`이 사용자 발화 중 하나의 부분 문자열(정규화 후)이 아니면 제거(공통 원칙 9 — 지어낸 인용 차단), `criteria[].quote`도 같은 검사 실패 시 null. 교정 0개면 `noCorrectionAlternative: {en, explanationKo}` 필수.

**오류 코드**
| HTTP | code | retryable | 앱 동작 (REQ-019) |
|------|------|-----------|------------------|
| 400 | `INVALID_REQUEST` | false | "요청에 문제가 있어요" + 개발 로그 |
| 401 | `UNAUTHORIZED` | false | "앱 설정 오류(토큰)" |
| 413 | `PAYLOAD_TOO_LARGE` | false | 대화 종료 유도 → 피드백 |
| 429 | `RATE_LIMITED` (상류 분당 한도, `Retry-After` 초) | true | "잠시 후 다시 시도" + 다시 시도 버튼 |
| 429 | `QUOTA_EXCEEDED` (상류 일일 한도/RESOURCE_EXHAUSTED 일일) | false | "오늘 AI 대화 한도에 도달했어요. 따라 하기·복습은 계속할 수 있어요" |
| 502 | `UPSTREAM_ERROR` / `UPSTREAM_BAD_OUTPUT` | true | "다시 시도" (자막 보존) |
| 504 | `UPSTREAM_TIMEOUT` (turn·hint 8초, feedback 15초 `[가정]`) | true | "다시 시도" |
| 500 | `INTERNAL` | true | "다시 시도" |
| — (앱) | `NETWORK_OFFLINE` | — | 대화 시작 버튼 비활성 + "인터넷 연결 필요" (expo-network로 감지) |

Gemini 429 구분 `[가정]`: 응답 `error.details`의 `QuotaFailure.violations[].quotaId`에 `PerDay`가 있으면 `QUOTA_EXCEEDED`, 그 외 `RATE_LIMITED`. 실제 응답 형태는 TASK-024에서 확인 후 테스트 픽스처로 고정.

## 7. AI 튜터 프롬프트 템플릿 위치·구성

위치(프록시, `wrangler deploy`로만 갱신):
```
proxy/src/prompts/
  principles.json        # PRD §6 원본을 데이터로: levels.{BEG,INT,ADV}.{vocab, maxSentences, maxWords, questionStyle,
                         #   recastPolicy, koreanPolicy}, common[] (공통 원칙 1~9 영어 지시문), version
  turn.system.ts         # 대화 턴 system 템플릿 (문자열 템플릿 함수, 로직 없음)
  hint.system.ts
  feedback.system.ts     # PRD §5.3 우선순위 1)~4), 형식, STT 오류 교정 금지, ≤3
  schemas.ts             # Gemini responseSchema (turn/hint/feedback)
  build.ts               # PromptBuilder: (kind, level, scenario, flags) → {systemInstruction, contents, responseSchema}
```
`turn.system` 구성 순서: ① 역할 선언(aiRole.name, description, setting) ② 장면 규칙(aiRules) ③ 사용자 목표·성공 조건(“대신 말해 주지 말 것”) ④ 레벨 규칙(principles.levels[level]) ⑤ 공통 원칙(principles.common: 역할 유지·영어만·recast 방식·되묻기·안전·종료) ⑥ 출력 형식(JSON 필드 정의) ⑦ (조건부) 마지막 턴 마무리 지시. 대화 이력은 `contents`에 `user`/`model` 역할로 매핑(openingLine은 첫 `model` 메시지).
`feedback.system`: 사용자 발화만 번호 붙여 인용 목록으로 제공 → "목록에 있는 문장만 quote로 쓸 것". `explanationKo`·`meaningKo`는 항상 생성(앱이 `koreanHelp`·레벨로 표시 여부 결정, 고급의 "한국어로 설명" 버튼도 같은 데이터 사용).
`principles.json.version`을 응답 헤더 `X-Prompt-Version`으로 돌려주고 앱은 `conversation`에 저장하지 않는다(개발 로그 표시만) `[가정]`.
프롬프트 품질 검증: (1) 스냅숏 테스트(구성 요소 포함 여부, 레벨별 수치 반영) (2) `proxy/scripts/eval-live.ts` — 실제 키로 고정 대화 5개(오류 문장 포함, §5.3 예시) 실행해 recast 포함·한글 없음·길이 규칙을 자동 점검, 수동 실행 전용(`npm run eval:live`, CI 아님, 키는 `.dev.vars`).

## 8. 상용화 확장 포인트 (인터페이스만)
(인증, 사용량 측정·한도, 결제 연동 지점, AI 제공자 어댑터)

이번 반복 구현 = **인터페이스 + 기본 구현(no-op/고정값)** 만. 실제 인증·과금 로직은 REQ-024~026 반복에서.

```ts
// proxy/src/providers/llm.ts — AI 제공자 어댑터 (이번 반복: GeminiProvider, FakeProvider 구현)
export interface LlmProvider {
  readonly id: string;                                   // "gemini", "fake"
  generateJson<T>(req: { system: string; contents: ChatContent[]; schema: JsonSchema;
                         model: string; timeoutMs: number }): Promise<T>;   // 실패 시 ProviderError(code)
}
export class ProviderError extends Error { code: 'RATE_LIMITED'|'QUOTA_EXCEEDED'|'UPSTREAM_ERROR'|'UPSTREAM_TIMEOUT'|'UPSTREAM_BAD_OUTPUT'; retryAfterSec?: number }

// proxy/src/auth.ts — 인증 (이번 반복: AppTokenAuth = X-App-Token 비교)
export interface Authenticator { authenticate(req: Request, env: Env): Promise<Principal | null>; }
export interface Principal { userId: string /* 이번 반복: "app" 고정 */; tier: 'free' | 'premium' /* 이번 반복: 'free' */; }

// proxy/src/usage.ts — 사용량 측정·한도 (이번 반복: NoopUsageMeter, 항상 허용)
export interface UsageMeter {
  check(p: Principal, kind: 'turn'|'hint'|'feedback'): Promise<{ allowed: boolean; reason?: 'DAILY_LIMIT' }>;
  record(p: Principal, kind: 'turn'|'hint'|'feedback', tokens?: { in: number; out: number }): Promise<void>;
}

// 앱 app/src/services/entitlements.ts — 결제 연동 지점 (이번 반복: 모두 free 고정)
export interface Entitlements { tier(): 'free'|'premium'; canUse(feature: 'roleplay'|'pronunciation'|'realtime'): boolean; }

// 앱 app/src/content/source.ts — 콘텐츠 원격 배포 자리 (이번 반복: BundledContentSource)
export interface ContentSource { listLessons(): Promise<LessonSummary[]>; getLesson(id: LessonId): Promise<Lesson>; }

// 앱 app/src/services/speech.ts — 음성 제공자 어댑터 (이번 반복: DeviceTts, DeviceStt)
export interface TtsEngine { speak(text: string, o: { rate: number; voiceId?: string; onDone(): void }): void; stop(): void; listVoices(): Promise<Voice[]>; }
export interface SttEngine { start(o: SttOptions): void; stop(): void; capabilities(): Promise<SttCapabilities>; on(e: SttEvent, cb: (...a: any[]) => void): () => void; }
```
연결 지점 요약: 앱 요청 헤더에 나중 `Authorization: Bearer <session>` 추가 자리(`TutorApiClient` 한곳), 프록시 라우터에서 `authenticate → usage.check → handler → usage.record` 순서 고정, DB 모든 행에 `user_id`(동기화 시 서버 ID로 교체), 결제는 앱 `Entitlements`만 바꾸면 화면이 따른다.

## 9. 보안·비용

| 항목 | 설계 | 검증 (TASK) |
|------|------|------------|
| AI 키 | Worker secret `GEMINI_API_KEY`만. 앱·저장소·`.env.example`에 없음. `proxy/.dev.vars`, `app/.env`는 gitignore (현재 `.gitignore`에 `.env`·`.env.*`는 있으나 `.dev.vars` 없음 → TASK-001에서 추가). 사람이 만든 Gemini 키 파일은 저장소 밖에 두거나 gitignore 대상 이름으로만 둔다 | TASK-047: 빌드 산출물(`ios` 번들, `npx expo export --platform ios` 결과)에서 `AIza` 패턴 grep 0건 |
| 앱 토큰 | `APP_TOKEN`(무작위 32바이트) — 비밀이 아님을 명시. 노출 시 secret 교체 + 재빌드 | TASK-023 401 테스트 |
| 전송 데이터 | 텍스트만(녹음 파일 경로·오디오 필드 없음). 요청 스키마가 알 수 없는 필드 거부(zod `strict`) | TASK-023, TASK-047 |
| 서버 로그 | 본문 로그 금지, `observability.enabled=false`, 오류 시 code·경로·지연만 | TASK-023 테스트: `console.*` 스파이로 본문 문자열 미출력 |
| 기기 데이터 | SQLite(앱 샌드박스), 녹음은 캐시 폴더·레슨 이탈 시 삭제 | TASK-022, TASK-047 |
| 프롬프트 주입 | 사용자 텍스트는 `contents`의 user 메시지로만, system에 넣지 않음. 공통 원칙 7(범위 밖 요청은 역할 안에서 돌림) | eval-live 시나리오 1개 |
| 비용 | Cloudflare Workers Free(일 10만 요청 `[가정: 현재 무료 한도]`, CPU 10ms — 상류 대기는 CPU 미포함), Gemini 무료 등급, 기기 STT/TTS → 월 0원. 결제 수단 미등록 상태 유지로 과금 차단 `[가정]` | 한 달 사용 후 대시보드 확인 (tester/사람) |
| 무료 Apple 계정 | 7일 만료 → `npx expo run:ios --device` 재실행 절차를 `app/README.md`에 기록 | TASK-003 |

## 10. 추적표와 TASK

### 10.1 폴더·명령 규약
```
eng-practice/
  app/                         # Expo 앱 (create-expo-app, TypeScript)
    src/app/                   # expo-router 라우트 (§4)
    src/components/ src/screens/ src/i18n/ko.ts
    src/lib/compare/ src/lib/srs.ts src/lib/routine.ts src/lib/diagnosis.ts
    src/data/ (db.ts, migrations/, repos/)   src/services/ (speech.ts, tutorApi.ts, recordings.ts, entitlements.ts)
    src/content/ (schema.ts, source.ts)      content/ (lessons/*.json, index.json, diagnosis.json, routine.json)
    tests/unit/ tests/component/ tests/manual/device-checklist.md
  proxy/                       # Cloudflare Worker
    src/ (index.ts, router.ts, auth.ts, usage.ts, errors.ts, validate.ts, handlers/, providers/, prompts/)
    tests/  scripts/eval-live.ts  wrangler.toml
```
| 목적 | 명령 (작업 폴더) |
|------|----------------|
| 앱 단위·컴포넌트 테스트 | `cd app && npm test` (= `jest`, preset `jest-expo`, `@testing-library/react-native`, 네이티브 모듈은 `tests/__mocks__`) |
| 앱 타입 검사 | `cd app && npm run typecheck` (= `tsc --noEmit`) |
| 콘텐츠 검증 | `cd app && npm run validate:content` (= `tsx scripts/validate-content.ts`, 실패 시 exit 1) |
| 프록시 테스트 | `cd proxy && npm test` (= `vitest run`, `@cloudflare/vitest-pool-workers`, Gemini는 `fetchMock`/FakeProvider) |
| 프록시 타입 검사 | `cd proxy && npm run typecheck` |
| 프록시 로컬 실행 | `cd proxy && npx wrangler dev` (`.dev.vars`의 키 사용) |
| 실시간 프롬프트 점검 (수동) | `cd proxy && npm run eval:live` |
| 실기기 실행 | `cd app && npx expo run:ios --device` (r2: `expo run:android` 행 삭제 — Android 범위 밖) |
| 전체(개발 완료 기준) | 위 4개(app test·typecheck·validate, proxy test·typecheck) 모두 exit 0 |

스캐폴딩 명령 예시(TASK-001): `npx create-expo-app@latest app --template default` → `cd app && npx expo install expo-speech expo-speech-recognition expo-audio expo-sqlite expo-network expo-build-properties` · `npm create cloudflare@latest proxy -- --type=hello-world --lang=ts` · `npm i zod zustand`.

### 10.2 REQ → 설계 요소 → TASK 추적표
| REQ/NFR | 설계 요소 | TASK |
|---------|----------|------|
| REQ-001 | S02, `diagnosis.json`, `lib/diagnosis.ts` | 010, 015, 033 |
| REQ-002 | S03, S14, `setting.level`, Level 상수 | 016, 033, 045 |
| REQ-003 | S04, `content/index.json`, `lesson_progress` | 006~009, 017, 034 |
| REQ-004 | S05, `routine.json`, `lib/routine.ts`, S16 | 010, 014, 035, 042 |
| REQ-005 | S06, TtsEngine, `modelDialogue` | 020, 036 |
| REQ-006 | S07, SttEngine, `lib/compare`, `shadow_attempt`, 녹음 수명 | 011, 012, 017, 021, 022, 037 |
| REQ-007 | 속도 상수, S06·S07 속도 토글 | 020, 036, 037 |
| REQ-008 | S08, `/v1/chat/turn`, PromptBuilder, `conversation`/`utterance` | 018, 024, 025, 026, 030, 038 |
| REQ-009 | S08 텍스트 입력·고치기·자막 토글 | 039 |
| REQ-010 | `principles.json` recast 정책, turn 템플릿, eval-live | 025, 026, 029 |
| REQ-011 | `/v1/chat/hint`, 오프라인 대체, `hints_used` | 027, 039 |
| REQ-012 | S09, `/v1/feedback`, 후처리, `feedback`/`correction`, 다시 말해 보기 | 018, 028, 041 |
| REQ-013 | `review_card`, dedupe, S16, S11 | 018, 041, 042, 043 |
| REQ-014 | `lib/srs.ts`, S10, 홈 배지, 루틴 1단계 | 013, 018, 034, 043 |
| REQ-015 | S12, S13, `study_day`, 연속일·시간 | 017, 044 |
| REQ-016 | S14, `setting` 키 전체, 음성 목록 | 016, 020, 045 |
| REQ-017 | S01, S14 삭제, wipe 트랜잭션, 녹음 삭제 | 018, 022, 032, 045 |
| REQ-018 | S15, SttEngine 오류 매핑·5초/60초, 텍스트 대체 | 021, 032, 040 |
| REQ-019 | 오류 코드표, TutorApiClient, expo-network, 힌트 대체 | 023, 024, 030, 040 |
| NFR-01 | ADR-001·002, dev build, iOS 실기기 빌드(iPhone·iPad 2종, r2) | 001, 002, 003, 004(범위 제외 ISS-001), 047 |
| NFR-02 | ADR-009 `useLayout`, 화면별 2칸 | 031, 034~045, 047 |
| NFR-03 | 턴 모델·타임아웃·"생각 중", 지연 계측 | 024, 038, 046 |
| NFR-04 | ADR-006 secret, 키 grep, 무료 플랜 | 001, 023, 029, 047 |
| NFR-05 | 텍스트만 전송, 무로그, 녹음 수명, wipe | 018, 022, 023, 032, 047 |
| NFR-06 | ADR-007 콘텐츠 JSON·principles.json, LlmProvider | 006, 024, 025 |
| NFR-07 | `i18n/ko.ts`, 판정 색+글자, 자막 | 031 |
| NFR-08 | 번들 콘텐츠, STT capabilities, 오프라인 배지 | 021, 030, 040, 047 |
| NFR-09 | §8 인터페이스, `user_id` | 016, 023, 024 |

### 10.3 TASK 목록
표기: 각 TASK ≤ 반나절(약 4시간) 목표. **[B2]** = 안 B 채택 시 iter-02로 미룰 TASK. "테스트" 명령은 §10.1. 모든 TASK 공통 완료 기준: 해당 폴더 `npm run typecheck` 통과 + 기존 테스트 깨짐 없음.

| TASK ID | 내용 | 관련 REQ/ISS | 의존 | 완료 기준 |
|---------|------|-------------|------|----------|
| TASK-001 | 저장소 스캐폴딩: `app/`(create-expo-app, TS, expo-router), `proxy/`(wrangler TS), §10.1 폴더, `.gitignore`에 `.dev.vars`·`app/.env`·`ios/`·`android/` 추가, `app/.env.example`(`EXPO_PUBLIC_PROXY_URL`, `EXPO_PUBLIC_APP_TOKEN` 빈 값) | NFR-01, 04 | — | `cd app && npm test` / `cd proxy && npm test`가 (빈 테스트 1개로) exit 0, `git check-ignore proxy/.dev.vars` 성공 |
| TASK-002 | dev build 설정: expo 플러그인(speech-recognition, audio, sqlite, build-properties), 권한 문구 한국어(iOS 마이크·음성 인식), `orientation:default`, iOS `requireFullScreen:false`, 설치 하한 iOS 16.4(ADR-002), bundle id. r2: Android 권한·minSdk 항목 제외 | NFR-01, 02 | 001 | `cd app && npx expo prebuild --clean --platform ios` 성공, 생성된 Info.plist에 마이크·음성 인식 권한 키 존재 (수동 확인 기록) |
| TASK-003 | iOS 실기기 빌드·설치 (Personal Team), 7일 재설치 절차를 `app/README.md`에 기록. **전제: 사람이 Xcode 26.4+·CocoaPods 설치, Apple 계정 로그인**. r2: 유일한 실기기 빌드 경로 | NFR-01 | 002 | `npx expo run:ios --device`로 iPhone·iPad에서 빈 홈 화면 실행 (dev-report에 기기·OS 기록) |
| TASK-004 | **[범위 제외(ISS-001)]** — r2 사람 결정으로 Android 제외. 수행하지 않음, Android 재추가 시 되살림. 원래 내용: Android 실기기 빌드·설치. **전제: 사람이 Android Studio(SDK 37, JDK 17 JBR) 설치, 기기 USB 디버깅** | NFR-01 | 002 | `npx expo run:android --device`로 폰·태블릿 실행 (dev-report에 기기·OS 기록) |
| TASK-005 | 테스트 인프라: jest-expo, RNTL, 네이티브 모듈 목(expo-speech, expo-speech-recognition, expo-sqlite는 in-memory 대체 또는 better-sqlite3 어댑터 `[가정]`), vitest pool workers | — | 001 | 각 목을 쓰는 샘플 테스트 1개씩 통과 (`cd app && npm test`, `cd proxy && npm test`) |
| TASK-006 | 레슨 zod 스키마(§5.3) + `validate-content.ts`(검증 규칙 전부) + `BundledContentSource` | NFR-06, REQ-003 | 001 | 규칙별 실패 픽스처 테스트(최소 10개) 통과, `npm run validate:content` 동작 |
| TASK-007 | INT-TRV-01 JSON 작성 (PRD §5 원문 그대로, 6줄 대화·8문장·시나리오·C1~C4·aiRules) | REQ-003, 005, 006, 008 | 006 | `npm run validate:content` 통과, 원문 대조 테스트(문장 수·openingLine 일치) |
| TASK-008 | 21-lessons.md → JSON 4개: BEG-BIZ-01, BEG-DAY-01, BEG-TRV-01, INT-BIZ-01 (원문 미완성이면 blocked로 dev-report 기록) | REQ-003, S1 | 006, planner 21-lessons | validate 통과, 각 레슨 원문과 문장 수 일치 |
| TASK-009 | 21-lessons.md → JSON 4개: INT-DAY-01, ADV-BIZ-01, ADV-DAY-01, ADV-TRV-01, `index.json` 9개 | REQ-003, S1 | 006, planner 21-lessons | validate 통과(9칸 각 ≥1 규칙 포함) |
| TASK-010 | `diagnosis.json`(6문항, 10-research §2 can-do) + `routine.json`(§5.4) + 각 스키마 | REQ-001, 004 | 006 | validate 통과, routine 레벨별 합 15분 테스트 |
| TASK-011 | `lib/compare/normalize.ts`: 소문자·문장부호·축약형 동치·aliases 치환 | REQ-006 | 001 | 단위 테스트 ≥15건(“512”=“five twelve”, isn't=is not, 대소문자·문장부호 무시) 통과 |
| TASK-012 | `lib/compare/align.ts`: 단어 정렬(match/substituted/missing/extra), 일치율, 판정(80/60), 분할 위치 | REQ-006, 012, 014 | 011 | 단위 테스트 ≥12건(완전 일치 100, 빈 인식 0, 경계값 80·79·60·59) 통과, 50단어 문장 처리 < 50ms |
| TASK-013 | `lib/srs.ts`: 생성·성공·실패·상한, 날짜 계산(로컬 날짜) **[B2]** | REQ-014 | 001 | 단위 테스트(1→3→7→14→30→30, 실패 시 내일, 월말·연말 경계) 통과 |
| TASK-014 | `lib/routine.ts`: 레벨별 단계·분, 복습 0개면 review 건너뜀, 다음 단계 계산 **[B2]** | REQ-004 | 010 | 단위 테스트(레벨 3×복습 유무 2 = 6케이스) 통과 |
| TASK-015 | `lib/diagnosis.ts` `recommendLevel` + 근거 문항 | REQ-001 | 010 | 단위 테스트: 64개 응답 조합 전부 레벨 1개 반환, 대표 6케이스 기대값 일치 |
| TASK-016 | DB 열기·마이그레이션(`user_version`)·`app_user` 생성·`SettingsRepo`(타입 있는 get/set, 레벨별 기본값) | REQ-002, 016, NFR-09 | 005 | 테스트: 첫 실행 기본값, 레벨 변경 후 재오픈 유지, 마이그레이션 2회 실행 무해 |
| TASK-017 | `ProgressRepo`(lesson_progress, shadow_attempt 최고 점수), `StudyRepo`(study_day 누적, 연속일 계산) | REQ-003, 006, 015 | 016 | 테스트: 최고 점수 갱신 규칙, 연속일(오늘/어제 기준, 끊김) 케이스 통과 |
| TASK-018 | `ConversationRepo`(conversation/utterance/feedback/correction), `ReviewRepo`(생성·dedupe·오늘 카드·삭제·SRS 적용), `wipeAll()` | REQ-008, 012, 013, 014, 017, NFR-05 | 016, 013 | 테스트: 같은 문장 2회 생성 시 1장, 오늘 카드 질의, wipe 후 모든 테이블 0행·새 user_id |
| TASK-019 | zustand 스토어: `lessonSession`(단계, 따라 하기 결과, 녹음 경로), `conversationSession`(턴, 상태 머신 idle/listening/sending/speaking/error/ended) | REQ-004, 006, 008 | 001 | 상태 전이 테스트(허용 전이만, error→retry 시 자막 보존) 통과 |
| TASK-020 | `DeviceTts`(expo-speech): speak/stop/onDone, rate 매핑, `en-*` 음성 목록, 줄 단위 큐 재생 콜백 | REQ-005, 007, 016 | 005 | 목 기반 테스트(큐 순서, stop 시 콜백 중단, 음성 필터) 통과; 실기기 탭→재생 ≤1초 수동 기록 |
| TASK-021 | `DeviceStt`(expo-speech-recognition): 권한 상태, capabilities(on-device, persist 지원), 5초 무음·60초 최대 타이머, 오류 매핑(PERMISSION_DENIED/NOT_SUPPORTED/NO_SPEECH/NETWORK/UNKNOWN) | REQ-006, 018, NFR-08 | 005 | 목 이벤트로 타이머·오류 매핑 테스트 통과; 실기기 2종(iPhone·iPad) 인식 1회 수동 기록 (r2) |
| TASK-022 | `recordings.ts`: 녹음 파일 캐시 경로, 재생(expo-audio), 레슨 이탈·앱 시작 시 삭제 | REQ-006, 017, NFR-05 | 021 | 테스트: cleanup 호출 시 폴더 비움; 실기기 레슨 이탈 후 파일 0개 수동 확인 |
| TASK-023 | 프록시 골격: 라우터, `AppTokenAuth`, `NoopUsageMeter`, zod strict 요청 검증, 크기 제한, 오류 형식, `/v1/health`, 무로그 | REQ-019, NFR-04, 05, 09 | 005 | vitest: 401·400(알 수 없는 필드·오디오 필드)·413·health, `console` 스파이로 본문 미출력 확인 |
| TASK-024 | `LlmProvider`, `GeminiProvider`(REST, responseSchema, 타임아웃, 429 PerDay 구분, 5xx 매핑), `FakeProvider` | REQ-008, 019, NFR-03, 06 | 023 | fetchMock 테스트: 정상·429(분/일)·500·타임아웃·잘못된 JSON 각각 올바른 ProviderError; 실제 키로 `wrangler dev` 호출 1회 성공 기록 |
| TASK-025 | `principles.json`(PRD §6 전 항목), turn/hint/feedback 템플릿, `PromptBuilder`, responseSchema | REQ-008, 010, 011, 012, NFR-06 | 023 | 스냅숏 테스트: 레벨별 수치(12단어·40단어·60단어 등)·공통 원칙 9개·aiRules·마지막 턴 지시 포함 |
| TASK-026 | `/v1/chat/turn` 핸들러: 이력 매핑, 마지막 턴 처리, 한글 응답 1회 재시도, 응답 필드 | REQ-008, 010 | 024, 025 | FakeProvider 테스트: 정상, turnIndex=maxTurns, 한글 포함 재시도, 오류 전파 |
| TASK-027 | `/v1/chat/hint` 핸들러: 1~2개 자르기, koreanHelp=false 시 ko 생략 | REQ-011 | 024, 025 | 테스트 통과 |
| TASK-028 | `/v1/feedback` 핸들러 + 후처리(result 계산, 교정 ≤3, 인용 검증, 0개 시 대안 필수) | REQ-012 | 024, 025 | 테스트: 교정 5개→3개, 지어낸 original 제거, criteria 개수→result(4/3/2), 0개 대안 누락 시 502 |
| TASK-029 | 배포: `wrangler.toml`(vars: 모델 ID, observability off), `wrangler secret put GEMINI_API_KEY`/`APP_TOKEN`, `eval-live.ts`(5개 대화, recast·영어만·길이 점검). **전제: 사람이 Cloudflare 계정·`wrangler login`** | REQ-010, NFR-04 | 026, 027, 028 | 배포 URL `/v1/health` 200, `npm run eval:live` 결과를 dev-report에 첨부 |
| TASK-030 | 앱 `TutorApiClient`: 헤더, 타임아웃(turn 10초·feedback 18초 클라이언트), 오류 코드→앱 오류 타입, `expo-network` 오프라인 감지 | REQ-008, 019, NFR-08 | 005, 023(계약) | 목 fetch 테스트: 각 오류 코드 매핑, 오프라인 시 요청 안 함 |
| TASK-031 | 공통 UI: `useLayout`(600 기준), 테마, `VerdictBadge`(색+글자), `TwoPane`, 버튼 최소 크기, `i18n/ko.ts` | NFR-02, 07 | 001 | 컴포넌트 테스트: width 599/600 전환, 배지 글자 표시 |
| TASK-032 | S01 시작·개인정보 안내 + 권한 요청 순서 + S15 원인별 모달(설정 열기·텍스트로 계속) + 첫 실행 리다이렉트 | REQ-017, 018, NFR-05 | 016, 021, 031 | 컴포넌트 테스트: 안내 문구 3요소 표시 후에만 권한 요청 호출, 거부 상태에서 S15 표시 |
| TASK-033 | S02 진단, S03 레벨 선택 (추천·근거·건너뛰기) | REQ-001, 002 | 015, 016, 031 | 컴포넌트 테스트: 6문항 응답→추천 표시, 건너뛰기→S03, 선택→setting 저장 |
| TASK-034 | S04 홈: 상황 세그먼트, 레슨 카드(완료 표시), 레벨·연속일 헤더, 오늘 복습 N 버튼, 태블릿 2칸 | REQ-003, 014, NFR-02 | 006, 017, 018, 031 | 컴포넌트 테스트: 레벨×상황 9조합 각 ≥1 카드, 완료 체크, 복습 0개 시 버튼 숨김 |
| TASK-035 | S05 레슨 시작·루틴 + 단계 자동 이어짐(라우트 push), 복습 단계 → S10 → 듣기 **[B2]** (안 B면 S05는 "듣기부터 시작" 단순 버전) | REQ-004 | 014, 019, 031 | 컴포넌트 테스트: 레벨별 분 표시, whyKo 6개, 복습 0개면 listen부터 |
| TASK-036 | S06 듣기: 순차 재생·줄 강조·줄 탭 재생·자막 가리기·한국어 뜻·속도(레슨 내 유지) | REQ-005, 007 | 020, 031 | 컴포넌트 테스트(TTS 목): 재생 순서·강조 인덱스·속도 0.75 전달·자막 off 시 영어 미노출 |
| TASK-037 | S07 따라 하기: 듣기→녹음→비교→결과(색+글자, 제안)→내 목소리(지원 시)→재시도·최고 점수 저장, 태블릿 목록 | REQ-006, 007, 018 | 012, 017, 020, 021, 022, 031 | 컴포넌트 테스트: 인식 결과 주입→판정·강조 단어, 재시도 시 최고 점수 유지, persist 미지원 시 버튼 숨김; 실기기 결과 ≤2초 수동 기록 |
| TASK-038 | S08 역할극 1: 시작 대사 TTS·턴 루프(STT→전송→TTS), 3초 "생각 중", 12턴/shouldEnd/끝내기 → 피드백, 대화·발화 저장 | REQ-008, NFR-03 | 018, 019, 020, 021, 030, 031 | 컴포넌트 테스트(목 API): 3턴 진행 후 utterance 7행, maxTurns 도달 시 종료, 빈 인식은 전송 안 함 |
| TASK-039 | S08 역할극 2: 텍스트 입력 모드, 인식 결과 "고치기", AI 자막 토글·"자막 보기", 힌트 패널(+오프라인 대체), 태블릿 2칸 | REQ-009, 011, NFR-02 | 038, 027 | 컴포넌트 테스트: 고친 문장이 전송됨(input_mode=edited), 힌트 사용 수 증가, 힌트 실패 시 targetExpressions 표시 |
| TASK-040 | S08 오류 처리: 다시 시도(자막 보존), QUOTA_EXCEEDED 안내, 오프라인 시 시작 버튼 비활성, clarification 2연속 → 텍스트 권유, 권한 거부 → 텍스트로 계속 | REQ-018, 019, NFR-08 | 038, 032 | 컴포넌트 테스트: 오류 코드 5종별 문구·버튼, 재시도 후 기존 자막 유지 |
| TASK-041 | S09 피드백: 진행 표시, 결과·조건·잘한 점·교정 카드, 0개 안내, 다시 말해 보기(비교 재사용), 한국어 표시 규칙(레벨·koreanHelp·"한국어로 설명"), 저장 | REQ-012, 013 | 012, 018, 030, 031 | 컴포넌트 테스트: 교정 0/1/3개 렌더, ADV+koreanHelp off 시 설명 숨김·버튼 노출, 다시 말해 보기 ≥80 성공 |
| TASK-042 | S16 마무리: 교정 + 따라 하기 almost/retry 문장 → 카드 생성(dedupe), 레슨 완료·학습 시간 기록, 요약 **[B2]** (안 B면 완료·시간 기록만) | REQ-004, 013, 015 | 018, 017, 041 | 테스트: 교정 2개+재시도 문장 1개 → 카드 3장(중복 제외), next_review_date=내일 |
| TASK-043 | S10 복습 세션(오늘 카드 순서, 말하기→비교→SRS 갱신) + S11 카드 목록·삭제 **[B2]** | REQ-013, 014 | 013, 018, 012, 021, 031 | 컴포넌트 테스트: 카드 3장 순서 진행, 성공/실패에 따른 다음 복습일, 삭제 확인 후 목록에서 제거 |
| TASK-044 | S12 진도(3×3 매트릭스, 연속일, 누적 시간, 최근 대화) + S13 대화 기록 상세 **[B2]** | REQ-015 | 017, 018, 031 | 컴포넌트 테스트: 완료 1건 후 해당 칸 1/1, 최근 대화 탭 → 자막·피드백 표시 |
| TASK-045 | S14 설정: 레벨, 음성 목록·미리 듣기, 기본 속도, 자막, 한국어 설명, 입력 방식, 데이터 안내, 모두 삭제(2단계 확인 → S01) **[B2 일부]** (안 B면 레벨·데이터 안내·모두 삭제만 iter-01) | REQ-016, 017, 002 | 016, 018, 020, 031 | 컴포넌트 테스트: 각 설정 저장·재로드, 삭제 후 onboarding 리다이렉트 |
| TASK-046 | 지연 계측(개발 빌드 전용): 턴별 `speechEnd→ttsStart` ms를 메모리에 기록, 개발 메뉴에서 중간값·90% 표시(저장·전송 안 함) | NFR-03 | 038 | 단위 테스트(중간값·p90 계산); 실기기 10턴 측정값을 dev-report에 기록 |
| TASK-047 | 실기기 통합 점검: `tests/manual/device-checklist.md` 작성·수행 — iPhone·iPad 2종 설치·레슨 1개 완료(r2: Android 항목 제외), 세로/가로·대화 중 회전, 비행기 모드 화면별, 번들 `AIza` grep 0건, 녹음 파일 0개, 요청 본문에 오디오 없음 | NFR-01, 02, 04, 05, 08, S1~S4 | 003, 029, 034~045 (r2: 004 의존 제거) | 체크리스트 전 항목 결과를 dev-report에 기록 (실패 항목은 ISS 후보로 명시) |

**TASK 수: 47개** — 수행 대상 46개 + 범위 제외 1개(TASK-004, ISS-001). 환경 준비는 사람 작업으로 §11 Q3.

## 개정 이력

| 개정 | 날짜 | 근거 | 바뀐 곳 | 요지 |
|------|------|------|--------|------|
| r1 | 2026-12-24 | 20-prd 승인본 | 전체 | 최초 작성 |
| r2 | 2026-12-24 | 사람 결정, ISS-001, docs/project-brief.md §4·§8, 40-dev-report §4-1 | 머리말, §1(범위 밖), §1.1 | Android를 범위 밖으로 적음. 환경 표에서 Android Studio·SDK·adb·JDK 17 삭제. Expo의 Android 값은 참고로만 남김 |
| r2 | 〃 | 〃 | ADR-001 | 맥락을 iPhone·iPad 2종으로 바꿈. 빌드 명령을 `run:ios`만 남김. `android.package`와 Android Studio 의존을 삭제. "Android 범위 밖, RN+Expo 구조 유지" 결과 추가 |
| r2 | 〃 | 〃 | ADR-002 | 설치 하한 iOS 16.4, 기능 보장 iOS 17만 남김. Android 기기 내 인식 감지와 API ≥33 persist 분기를 설계 요구에서 뺌(코드 분기는 지우지 않아도 됨) |
| r2 | 〃 | 〃 | ADR-005 | 원격 인식 고지를 Apple 음성 서버만으로 바꿈. 음성 어댑터는 플랫폼 중립으로 유지 |
| r2 | 〃 | 〃 | ADR-009, §3, §4 공통 | 기기 표기를 iPhone/iPad로, 구성도의 Android·Google 삭제, 터치 영역 기준을 44pt로 |
| r2 | 〃 | 〃 | §9, §10.1 | 키 grep 대상에서 `android` 번들 삭제, 실기기 명령에서 `expo run:android` 삭제 |
| r2 | 〃 | 〃 | §10.2 NFR-01 | iPhone·iPad 2종으로 고침. TASK-004는 "범위 제외"로 남김. REQ·NFR 매핑은 유지 |
| r2 | 〃 | 〃 | TASK-002 | Android RECORD_AUDIO·minSdk 24 삭제. 완료 기준을 `prebuild --platform ios` + Info.plist 권한 키로 |
| r2 | 〃 | 〃 | TASK-003 | 유일한 실기기 빌드 경로라고 명시 |
| r2 | 〃 | 〃 | **TASK-004** | **범위 제외(ISS-001)**. 삭제하지 않고 남김, Android 재추가 시 되살림 |
| r2 | 〃 | 〃 | TASK-021 | 실기기 4종 → iPhone·iPad 2종 |
| r2 | 〃 | 〃 | TASK-047 | 설치 4종 → 2종, Android 항목 제외, 의존에서 004 삭제 |
| r2 | 〃 | 〃 | §11 Q2·Q3, [가정] 3·12 | Android OS 하한, Android Studio 준비, Android 13+ persist, JDK 17 가정 삭제 |

r2에서 반영하지 않은 것: 40-dev-report §4의 2~11항(테스트 러너 패키지, 목 경로, SQLite 목, 마이그레이션 형식 등)은 Android와 관계없어 이번 개정 범위 밖이다. 별도로 반영하거나 ISS로 처리한다.

## 11. 열린 질문 / [가정]

**사람이 정할 항목**
| # | 항목 | architect 기본값·근거 |
|---|------|---------------------|
| Q1 | **안 A(19개 전부) vs 안 B(iter-01 핵심 14개 / iter-02 5개)** | TASK 47개 × 반나절 ≈ **개발 23.5일분**(테스트 작성 포함, 실기기 대기 제외) `[가정: 1 TASK = 0.5일]`. 안 B로 미루는 몫: [B2] 표시 TASK-013, 014, 043, 044 전부 + 035·042·045 일부 ≈ **5.5 TASK(약 2.8일, 12%)** — iter-01은 약 41.5 TASK(≈20.7일). 의존 때문에 018(ReviewRepo)·017(StudyRepo)는 안 B에서도 대부분 필요하다. **architect 의견: 절감 폭이 작고 S1~S4 검증에는 영향이 없으므로 안 A 유지를 권하되, 일정 위험의 주원인은 TASK 수보다 실기기 환경(Q3)이다.** 결정은 사람. |
| Q2 | D4 기기 OS 버전 | `[가정]` 설치 하한 iOS 16.4, 기능 보장 iOS 17 (ADR-002, r2). 실제 iPhone·iPad 2종의 OS 버전을 알려 주면 녹음 재생·기기 내 인식 지원 여부를 재확인 |
| Q3 | 개발 환경 준비 (사람 작업, TASK-003·029 전제) | ① App Store에서 **Xcode 26.4 이상** 설치 + `sudo xcode-select -s /Applications/Xcode.app` + Apple 계정 로그인(Personal Team) ② **CocoaPods** 설치 ③ **Cloudflare 계정** + `npx wrangler login` ④ Gemini 키를 `wrangler secret put GEMINI_API_KEY`로 등록(키 파일은 저장소 밖 또는 gitignore 대상 이름). r2: Android Studio·SDK·JDK 17·adb·USB 디버깅 항목 삭제 |
| Q4 | Gemini 모델 ID | `[가정]` 턴·힌트 = Flash-Lite 계열, 피드백 = Flash 계열 최신 무료 모델. 무료 등급에서 실제 사용 가능한 ID와 RPD는 AI Studio에서 확인(10-research §7 Q2) — developer가 `GET /v1beta/models` 결과로 확정 |

**[가정] 목록 (기본값으로 진행)**
1. bundle id `dev.personal.engpractice`.
2. TTS rate 0.75 / 1.0 그대로 매핑(플랫폼 체감 차이는 실기기 후 상수 조정).
3. 녹음 파일 저장(내 목소리 듣기)은 iOS에서 지원한다고 보고, capabilities가 미지원이면 버튼을 숨긴다(r2: Android 13+ 조건 삭제).
4. 축약형 동치표(isn't=is not 등)를 따라 하기 비교에 적용.
5. 레슨 완료 = 피드백 화면 도달.
6. SRS 30일 단계 성공 시 30일 유지.
7. 진단 채점 규칙(§5.4).
8. 루틴 레벨별 분 배분(§5.4) — BEG·ADV는 PRD "초급 듣기·따라 하기↑, 고급 역할극 7분" 해석.
9. 타임아웃: 프록시 turn·hint 8초 / feedback 15초, 앱 10초 / 18초.
10. Gemini 429 일일/분당 구분 방식(TASK-024에서 실제 응답 확인).
11. Cloudflare Workers Free 한도(일 10만 요청)와 결제 수단 미등록으로 과금 차단.
12. Xcode 26.x가 이 Intel Mac(macOS 26.5.2)에서 동작한다(r2: JDK 17 가정 삭제).
13. `APP_TOKEN`은 비밀이 아닌 앱 식별 토큰으로 감수(개인용).
14. 교정 카드 앞면 한국어 뜻은 LLM의 `meaningKo` 사용.
15. 21-lessons.md에 없는 JSON 보조 필드(`goalStepsKo`, `checkForAi`, `aliases`)는 developer가 원문에서 분해, 해석 필요 시 dev-report에 기록.
16. 홈 상황 탭의 기본 선택은 마지막으로 고른 상황(없으면 여행) — 설정 키 추가 없이 zustand 세션 값.

**ACCEPTANCE 자체 점검**
- [x] scope의 모든 REQ/ISS가 추적표에 매핑 — REQ-001~019, NFR-01~09 전부 §10.2에 있음 (배정 ISS 없음)
- [x] ADR ≥ 6개 — ADR-001~009 (프레임워크, 최소 OS, 상태·저장, LLM, STT/TTS·음성, 백엔드, 콘텐츠 형식, 판정, 네비게이션)
- [x] 구성도(§3)·화면 목록(§4)·데이터 모델(§5)·API 계약(§6) 존재
- [x] TASK마다 완료 기준, 테스트 실행 명령(§10.1, 각 TASK 완료 기준) 명시
- [x] frontmatter 완성, status: ready
