---
doc_id: iter-03/30-design
stage: design
iteration: 03
author_agent: architect
inputs: [iter-01/20-prd (r2), iter-01/30-design (r2), iter-02/30-design, iter-02/40-dev-report, iter-02/50-test-report, iter-02/60-review, iter-02/70-iteration-summary, loop/STATUS, loop/BACKLOG]
status: ready            # draft | ready | approved | rejected | blocked
next_agent: developer
issues_closed: []
issues_opened: []
updated: 2026-12-25
---

# 30. 기술 설계 (iter-03 개정)

> **읽는 법**: 이 문서는 iter-02/30-design.md(이하 "i2")에서 **바뀐 부분만** 적는다. 우선순위는 이 문서 → i2 → iter-01/30-design.md r2(이하 "r2")다. 여기 없는 내용은 앞 문서가 그대로 유효하다.
> **표기**: `[가정]` = 실기기·실키 없이 정한 값(§11에 모음). `[확인]` = 2026-12-25에 이 저장소의 코드·모듈 소스·테스트 실행으로 확인한 사실.

## 1. 이번 반복 범위 (REQ / ISS)

| 구분 | 항목 |
|------|------|
| 새 REQ | 없음. REQ-001~019, NFR-01~09는 유지하고 회귀 검증한다. REQ-012·015의 부분 충족을 해소한다 |
| P0 (S2) | ISS-011 (코드 완료, 실기기 확인만 남음) |
| P1 (S3) | ISS-026, 030, 031, 027, 032, 033, 025, 014 |
| P2 (S4) | ISS-028+038, 029+035, 034, 036, 037 |
| 설계 동기화 | iter-02/40-dev-report §4-2 (별칭 적용 범위) → §5.4 |
| 범위 밖 | ISS-022·023(보류), REQ-020~027, -02 레슨, Android |

### 1.1 이번에 확인한 사실 (설계 근거)
| # | 사실 [확인] | 영향 |
|---|------------|------|
| G1 | 사용자 1000자 × 12턴의 피드백 본문은 가장 긴 레슨(ADV-BIZ-01)에서 AI 응답이 400자면 21.8KB, 1000자(상한)여도 29.0KB다 | 발화 상한을 1000자로 올려도 본문 상한 32KB를 바꿀 필요가 없다 (영어 기준) |
| G2 | TC-008-21은 "발화 길이 > `MAX_USER_TEXT`"를 전제로 검사한다. 발화는 779자다 | 상한을 1000으로 올리면 **전제가 깨져 테스트가 실패한다.** 고칠 수 있는 테스트 목록(§10.1)에 넣었다 |
| G3 | 기존 테스트 2건이 발화 0개로 "대화 끝내기"를 누르고 피드백 이동·저장을 기대한다 (`roleplay.test.tsx`) | ISS-031의 결정과 충돌한다. §10.1 목록에 넣었다 |
| G4 | jest 설정에 `testTimeout: 30000`을 넣고 캐시 없이 돌리면 시간 초과 0건, 알려진 5건만 실패한다 | ISS-025 해결 방법으로 쓴다 |
| G5 | 앱의 esbuild와 `NODE_PATH=app/node_modules`로 `proxy/node_modules` 없는 프록시 소스를 묶을 수 있고, 결과도 실행된다. 두 폴더의 zod는 4.6.7로 같다 | tester 테스트가 `proxy/`의 `npm install`을 요구하지 않게 할 수 있다 |
| G6 | jest `globalSetup`에서 `process.env.TZ`를 정하면 `TZ=UTC`로 실행해도 테스트가 한국 시간으로 돈다 | ISS-037을 어느 환경에서든 같은 방법으로 검증할 수 있다 |
| G7 | 영어 기기 내 인식을 쓸 수 없는데 `requiresOnDeviceRecognition: true`로 시작하면 모듈은 `not-allowed` 오류를 보낸다. 앱은 이것을 `PERMISSION_DENIED`로 바꾼다 | ISS-033의 ②번 경우에는 "인식 시작 오류"가 아니라 **"마이크 권한이 필요해요"라는 잘못된 안내**가 나온다. 메시지로 구분해야 한다(§8.3) |
| G8 | 이 모듈에는 언어를 지정해 기기 내 인식 지원을 묻는 iOS API가 없다. `installedLocales`도 지원 목록과 같은 값이다 | 미리 물어볼 수 없으므로 "먼저 시도하고 실패하면 전환"이 유일한 방법이다 |
| G9 | S05 "시작"도 `markInProgress` 저장이 실패하면 다음 화면으로 가지 않는다. S09는 저장이 실패하면 완료 기록을 건너뛴다 | ISS-029·035와 원인이 같다. 저장 정책(ADR-021)을 여기에도 적용한다 |

## 2. ADR (설계 결정 기록)

ADR-001~016은 모두 유효하다. 달라진 관계는 다음과 같다.

| 기존 ADR | 이번 상태 |
|--------|----------|
| ADR-001 프레임워크, 002 최소 OS, 003 상태·저장, 004 LLM, 006 프록시, 007 콘텐츠, 009·014 네비게이션, 013·015·016 | 변경 없음 (003의 저장 실패 처리는 ADR-021로 보완) |
| ADR-005·012 음성 | ADR-023(조건부 전환), §8.2(재생·마이크 규칙)로 보완 |
| ADR-008 단어 비교 | §5.4에 별칭 적용 범위 명시 |
| ADR-010 12턴 계약 | ADR-017(발화 상한), ADR-022(조기 종료)로 보완 |
| ADR-011 자동 전송 | 상한을 넘은 발화만 예외로 자동 전송하지 않는다 (ADR-017) |

### ADR-017 발화 상한 1000자, 넘으면 막지 않고 고치게 한다 (ISS-026)
- 맥락: 말하기는 최대 60초(REQ-018)인데 프록시는 500자까지만 받는다. 약 90단어를 넘기면 재시도할 수 없는 400이 나와 대화를 이어 갈 수 없다.
- 선택지: (a) 상한만 올림 (b) 앱이 1000자에서 자름 (c) **상한 1000자 + 넘으면 전송하지 않고 고치기 창을 연다**.
- 결정: **(c)**. 60초에 150단어면 약 830자, 빠른 180단어면 약 990자다 `[가정: 단어당 5.5자]`. 정상적인 발화는 모두 들어온다. 넘은 경우에는 인식된 문장 전체를 편집창에 넣고 줄이게 한다.
- 결과·트레이드오프: (b)는 사용자가 한 말을 말없이 잃게 해서 버렸다. 본문 상한 32KB는 그대로다(G1). 상수가 앱과 프록시 두 곳에 생기므로 두 값이 같은지 테스트로 확인한다.

### ADR-018 "다시 말해 보기"는 뜻만 보고 말한다 (ISS-030)
- 맥락: 고친 문장이 보이는 상태로 말하면 떠올리기가 아니라 읽기가 된다(PRD §5.3-5).
- 선택지: (a) 고친 문장만 가림 (b) **말하는 동안 그 카드의 문장과 설명을 모두 가리고 뜻만 표시** (c) 별도 화면.
- 결정: **(b)**. 내 원문·고친 문장·자연스러운 표현·설명을 가린다. 설명에도 정답 단어가 들어가기 때문이다. 결과가 나오거나 빈 인식·오류로 끝나면 다시 보인다. 뜻이 없으면 내 원문을 보여 주고 "고쳐서 말해 보세요"라고 안내한다.
- 결과·트레이드오프: 뜻이 없을 때도 정답은 나오지 않고 prompt형 교정의 성격이 유지된다. 버튼을 누르기 직전에 문장을 읽을 수는 있다. PRD 흐름상 피드백을 먼저 보여 주므로 감수한다.

### ADR-019 한마디도 하지 않은 대화는 피드백도 완료도 없다 (ISS-031)
- 맥락: 발화 0개로 끝내도 피드백을 요청하고 레슨이 완료된다. 하지 않은 말을 칭찬할 수 있고 무료 한도도 쓴다.
- 선택지: (a) 끝내기 버튼을 비활성화 (b) **안내 후 계속하기/나가기 선택** (c) 바로 홈으로.
- 결정: **(b)**. 발화 0개에서 "대화 끝내기"를 누르면 안내를 보인다. "나가기"는 피드백을 건너뛰고 **마무리(S16)** 로 간다. 프록시도 사용자 발화가 없는 피드백 요청을 400으로 거부한다.
- **레슨 완료 기준(확정)**: 사용자 발화가 1개 이상인 대화의 피드백을 받았을 때 `completed`가 된다. r2 §5.2의 "피드백 표시 = 완료"를 이것으로 바꾼다.
- 결과·트레이드오프: (a)는 왜 못 누르는지 알 수 없다. (c)는 따라 하기에서 만든 복습 카드와 학습 시간을 잃는다. 그래서 마무리로 보낸다. 완료가 아닌 레슨에는 마무리 화면에 그 사실을 한 줄로 알린다.

### ADR-020 피드백 표시는 공용 컴포넌트 하나로 (ISS-032)
- 맥락: S09와 S13이 같은 데이터를 따로 그려서 S13에 자연스러운 표현·인용·조건 설명이 빠졌다.
- 선택지: (a) S13에 빠진 항목만 추가 (b) **표시 부품을 `components/FeedbackParts.tsx`로 뽑아 함께 사용** (c) S13이 S09 화면을 읽기 전용 모드로 렌더.
- 결정: **(b)**. S09는 요청·저장·말하기 흐름을, S13은 자막과 배치를 맡는다. 내용 표시는 공용 부품만 한다.
- 결과·트레이드오프: (c)는 S09에 읽기 전용 분기가 늘어난다. (b)는 한쪽에 항목을 더하면 다른 쪽에도 나온다. 기존 testID 규칙을 지켜 테스트를 고치지 않는다.

### ADR-021 자동 저장 실패는 학습을 막지 않는다 (ISS-029·035)
- 맥락: 저장 뒤에 이동·재생하는 코드가 저장 성공만 가정한다. 실패하면 버튼이 반응하지 않거나 화면에 갇힌다.
- 선택지: (a) 저장 실패마다 다시 시도 창 (b) **실패를 삼키고 계속 진행, 마무리에서 한 번 알림** (c) 메모리 큐에 두고 나중에 재저장.
- 결정: **(b)**. 학습 흐름의 자동 저장은 모두 `autosave()`를 거친다. 이 함수는 reject하지 않는다. 실패하면 레슨 세션에 표시만 남기고, S16에서 "일부 기록을 저장하지 못했어요"를 보인다.
- 적용하지 않는 곳: 사용자가 직접 실행한 설정 변경·카드 삭제·모두 삭제, 그리고 데이터 읽기.
- 결과·트레이드오프: 실패한 기록은 복구되지 않는다. 학습 시간 저장은 두 번 실행하면 중복되므로 자동 재시도를 두지 않는다. 디스크가 가득 찬 경우처럼 드문 조건이라 (c)의 복잡도는 필요 없다.

### ADR-022 대화를 끝내는 응답에는 질문이 없다 (ISS-034)
- 맥락: 원칙 2("매 턴 질문·제안으로 끝냄")와 원칙 8("인사로 끝냄")이 조기 종료(12턴 전 `shouldEnd=true`)에서 충돌한다. 12번째 턴에만 예외 문구와 후처리가 있다.
- 선택지: (a) 후처리만 넓힘 (b) 프롬프트만 고침 (c) **둘 다**.
- 결정: **(c)**. 원칙 2에 예외를 적고 원칙 8에 "질문하지 않는다"를 넣는다. 후처리는 `shouldEnd=true`인 모든 응답에 적용한다. 12턴 전인데 응답이 질문 한 문장뿐이면 끝내지 않고 `shouldEnd=false`로 바꾼다.
- 결과·트레이드오프: 모델이 규칙을 어겨도 "질문을 던진 채 종료"가 나오지 않는다. PRD §6 원칙의 뜻은 바꾸지 않고 두 원칙의 우선순위만 분명히 하므로 게이트 A는 필요 없다.

### ADR-023 기기 내 인식: 먼저 시도하고, 영어 미지원일 때만 서버로 한 번 전환 (ISS-033, **조건부**)
- 맥락: 모듈은 지원 여부를 기기 언어로 답한다. 영어의 지원 여부를 미리 물어볼 방법은 없다(G8).
- 선택지: (a) 지금처럼 모듈 응답을 믿음 (b) **항상 기기 내 인식으로 시작하고, "미지원" 오류일 때만 서버 인식으로 한 번 다시 시작** (c) 항상 서버 인식.
- 결정: 방식은 **(b)** 로 확정하고, **적용은 M-13 결과에 따른다**(§8.3의 판정표). 이번 반복에서는 코드를 바꾸지 않고 TASK도 만들지 않는다.
- 결과·트레이드오프: 한국어와 영어의 지원이 실제로 다른지는 확인되지 않았다. 문제가 없을 수도 있는 곳에 재시작 경로를 넣지 않는다. (c)는 소리가 항상 기기 밖으로 나가 NFR-05·08에 어긋난다.

### ADR-024 테스트 실행 환경은 설정 파일이 책임진다 (ISS-025)
- 맥락: 판정용 명령에 옵션을 붙여야 했고, 앱 테스트가 `proxy/node_modules`를 요구했다. 새 기기에서 통과율이 달라진다.
- 선택지: (a) 문서로 안내 (b) **jest 설정과 테스트 도우미에 넣음**.
- 결정: **(b)**. `testTimeout: 30000`, 표준 시간대 `Asia/Seoul`을 설정에 넣는다. 프록시 소스는 앱의 esbuild로 묶는다. **표준 명령은 `cd app && npm test`가 된다.**
- 결과·트레이드오프: 앱 테스트는 `app/`의 `npm install`만 있으면 된다. 프록시를 앱 쪽 zod로 묶으므로 두 폴더의 zod 주 버전을 같게 유지해야 한다. 진짜로 멈춘 테스트는 30초 뒤에 실패한다.

## 3. 시스템 구성도

구성 요소와 연결은 i2 §3과 같다. 굵은 글씨가 이번에 바뀌는 부분이다.

```mermaid
flowchart LR
  subgraph Device[기기: iPhone / iPad]
    UI[화면] --> Loop[useRoleplayLoop<br/><b>발화 0개 종료·긴 발화 고치기</b>]
    UI --> Parts[<b>FeedbackParts</b><br/>S09·S13 공용]
    UI --> Speech[SpeechService]
    UI --> Rec[RecordingsService<br/><b>stop 추가</b>]
    Loop --> Speech
    Loop --> Api[TutorApiClient<br/><b>MAX_USER_TEXT</b>]
    UI --> Auto[<b>autosave</b>]
    Loop --> Auto
    Auto --> Repo[Repositories] --> DB[(expo-sqlite<br/>v2 그대로)]
    UI --> Content[[번들 JSON]]
  end
  Api -- HTTPS JSON 텍스트만 --> Proxy
  subgraph CF[Cloudflare Workers Free]
    Proxy[검증 <b>발화 ≤ 1000자,<br/>피드백은 사용자 발화 필수</b>] --> Prompt[PromptBuilder<br/><b>종료 규칙</b>]
    Prompt --> Adapter[LlmProvider] --> Post[<b>종료 응답 후처리</b>]
  end
  Adapter --> GAPI[Gemini API 무료 등급]
```

**역할극 종료 흐름**
```mermaid
flowchart TD
  F[인식 끝 / 보내기] --> L{1000자 이하?}
  L -- 예 --> T[전송, i2 §3 시퀀스 그대로]
  L -- 아니요 --> E[편집창에 전체 문장<br/>1000자 이하가 되면 보내기 가능]
  E --> F
  B[대화 끝내기] --> N{사용자 발화 ≥ 1?}
  N -- 예 --> FB[S09 피드백] --> C[레슨 완료 기록] --> D[S16 마무리]
  N -- 아니요 --> G[안내: 아직 말한 문장이 없어요]
  G -- 대화 계속하기 --> R[대화로 돌아감]
  G -- 나가기 --> D2[S16 마무리<br/>완료 기록 없음, 카드·시간은 저장]
```

## 4. 화면 목록과 네비게이션

라우트의 추가·삭제는 없다. **바뀌는 화면만** 적었다.

| 화면 ID | 이름 | 관련 REQ | 폰 레이아웃 | 태블릿 레이아웃 |
|---------|------|---------|-----------|---------------|
| S05 | 레슨 시작 | REQ-004 | 배치 변경 없음. 저장이 실패해도 다음 단계로 간다 | 같음 |
| S07 | 따라 하기 | REQ-006, 018 | 녹음 중 "원어민 듣기" 비활성. 재생·마이크 규칙은 §8.2 | 같음 |
| S08 | AI 역할극 | REQ-008, 009, 011, 018 | 발화 0개 종료 안내(§4.1), 긴 발화 안내(§4.2), 힌트 대기 표시(§4.3) | **배너는 왼쪽 자막 끝, 힌트는 오른쪽 목표 위**(§4.4) |
| S09 | 피드백 | REQ-012, 016 | "다시 말해 보기" 가리기(§4.5). 표시는 공용 부품(§4.6) | 같음. 말하는 동안 왼쪽 목록의 그 항목은 원문 대신 "말하는 중…" |
| S10 | 복습 | REQ-014, 018 | 듣는 중 "들어 보기" 비활성. 저장 실패 시 결과는 보이고 다음 복습일 자리에 안내 | 같음 |
| S11 | 복습 카드 목록 | REQ-013 | 출처를 레슨 제목으로 표시(없는 레슨이면 ID) | 같음 |
| S12 | 진도 | REQ-015 | 최근 대화 날짜를 기기 로컬 날짜로 | 같음 |
| S13 | 대화 기록 상세 | REQ-015, 016 | 제목 = 레슨 제목. 피드백 전체 항목(§4.6) | 2칸 유지 |
| S16 | 마무리 | REQ-013, 015 | 완료 아님 안내, 저장 실패 안내(§4.7) | 같음 |

### 4.1 S08: 발화 0개로 끝내기 (ISS-031)
- 조건: "대화 끝내기"를 눌렀을 때 `conversationSession.turns === 0`. 고치는 중이라 발화를 회수한 상태도 0개다.
- 동작: 재생과 듣기를 멈추고(`tts.stop()`, `cancel()`) 상태를 `idle`로 돌린다. 하단 컨트롤 자리에 아래 안내를 보인다(testID `rp-noturns`). 화면 위에 뜨는 모달은 쓰지 않는다.

| 요소 | 문구 | 동작 |
|------|------|------|
| 본문 | 아직 말한 문장이 없어요. 한 문장이라도 말하면 피드백을 받을 수 있어요. | — |
| 버튼 `rp-noturns-continue` | 대화 계속하기 | 안내를 닫고 컨트롤을 되돌린다. 고치던 문장은 유지 |
| 버튼 `rp-noturns-leave` (보조) | 대화 없이 마무리하기 | `loop.leave()` → S16 |

- `leave()`는 상태를 `ended`로 바꾸고 `setStep("wrapup")` 뒤 S16으로 간다. `conversations.end()`는 부르지 않는다. 그래서 발화가 없는 대화는 최근 기록에 나오지 않는다(역할극 도중 뒤로 가기와 같은 처리).

### 4.2 S08: 1000자를 넘은 발화 (ISS-026)
- **음성**: `onFinal`의 문장이 `MAX_USER_TEXT`를 넘으면 전송하지 않는다. 자막에도 추가하지 않는다. `idle` 상태에서 편집창을 열고 문장 전체를 넣는다. 보내면 `input_mode="edited"`, `stt_raw`는 처음 인식 문장이다.
- **편집창·텍스트 모드 공통**: `trim()`한 길이가 상한을 넘으면 "보내기"를 비활성화하고 `rp-too-long`에 안내를 보인다. 문구: `문장이 길어요. 1000자까지 보낼 수 있어요 (지금 N자)`.
- `TextInput`의 `maxLength={500}`은 **없앤다**. 고치는 중(`editing`)에는 `multiline`에 최대 높이 120pt를 준다.

### 4.3 S08: 힌트 요청 상태 (ISS-028·038)
- 요청 중에는 "힌트" 버튼을 비활성화하고 `rp-hint-loading`에 `힌트를 불러오는 중…`을 보인다.
- 요청마다 순번을 두고, 응답(실패 포함)의 순번이 다르면 버린다. 순번은 `turns`가 바뀔 때, 대화가 끝날 때, 화면을 나갈 때 늘린다. 이때 대기 표시와 힌트도 지운다.
- 사용 횟수는 버튼이 눌린 때 1회만 늘린다. 버려진 힌트도 센다(요청은 나갔으므로).

### 4.4 S08 태블릿: 안내 위치 (ISS-036)
```
왼쪽 칸: 자막 ScrollView (자동 스크롤) → 끝에 배너(생각 중·다시 말해 주세요·텍스트 권유·sayThis·오류+다시 시도)
오른쪽 칸: ScrollView [ 힌트(대기 표시 포함) → 목표 단계 → 턴 n/12 ] + 하단 고정 컨트롤
```
- 배너는 폰과 똑같이 자막 끝에 두어 이미 있는 자동 스크롤을 함께 쓴다. 힌트는 NFR-02("목표·힌트 패널")대로 오른쪽에 두되 맨 위로 올린다.
- 힌트나 대기 표시가 나타나면 오른쪽 ScrollView를 `scrollTo({ y: 0, animated: true })`로 맨 위로 올린다.
- 폰 배치는 그대로다(배너와 힌트 모두 자막 끝).

### 4.5 S09: "다시 말해 보기" 중 표시 (ISS-030)
| 상태 (`sayingIdx === i`인 동안 = 버튼을 누른 때부터 듣기가 끝날 때까지) | 표시 |
|------|------|
| 뜻이 있음 (`meaningKo`에 한글이 1자 이상) | `fb-recall-{i}`: "한국어 뜻을 보고 고친 문장을 말해 보세요 — {뜻}" |
| 뜻이 없음 | `fb-recall-{i}`: "내 문장을 고쳐서 다시 말해 보세요 — “{원문}”" |
| 두 경우 모두 가리는 것 | 내 원문(뜻이 없을 때의 위 문구는 예외), 고친 문장, 더 자연스러운 표현, 설명과 "한국어로 설명" 버튼 |
| 결과·빈 인식·오류·권한 문제 | 카드 전체를 다시 표시. 결과 표시는 지금과 같음 |

- 다른 교정 카드는 그대로 둔다. 펼친 설명(`koOpen`)은 유지한다.

### 4.6 `FeedbackParts` 표시 항목 (ISS-032)
`P` 열은 testID 접두사다(S09 = `fb`, S13 = `cd`).

| 부품 | 표시 | S09 | S13 | testID |
|------|------|-----|-----|--------|
| `CriteriaList` | `✓ 달성 / ✗ 미달성 · C1 {descriptionKo}`와 인용 | O | O | `P-crit-{id}` |
| `GoodPoint` | 인용(있으면)과 설명(`KoreanNote`) | O | O | `P-ko-good`, `P-good-explain` |
| `CorrectionBody` | 내 원문, 고친 문장, 더 자연스러운 표현(BEG 제외), 설명 | O | O | `P-ko-{i}`, `P-explain-{i}` |
| 〃 `showMeaning` | 뜻 (있을 때만) | X (§4.5에서만) | O | `cd-meaning-{i}` |
| `NoCorrections` | "교정할 표현이 없어요", 대안 표현과 설명 | O | O | `P-no-corrections`, `P-ko-alt`, `P-alt-explain` |

- 조건 목록은 **저장된 `criteria` 순서**로 그리고, 설명은 레슨의 `successCriteria`에서 찾는다. 레슨이나 조건이 없으면 ID만 보인다.
- "더 자연스러운 표현"의 레벨 기준: S09는 지금처럼 현재 레벨, S13은 **대화할 때의 레벨**(`conversation.level`).
- S13은 `useLoad` 안에서 대화를 읽은 뒤 `content.getLesson(lessonId)`를 부른다(실패하면 null). 제목은 `lesson.title.ko`, 없으면 레슨 ID다(testID `cd-title`).
- 한국어 설명 규칙은 i2 §4.3 그대로다.

### 4.7 S16 추가 안내
| 조건 | 문구 | testID |
|------|------|--------|
| 피드백 없이 마무리에 왔음 (발화 0개, 피드백 실패) | AI 대화 피드백까지 마치면 이 레슨이 완료로 표시돼요. | `done-incomplete` |
| 레슨 중 자동 저장이 하나라도 실패 | 일부 기록을 저장하지 못했어요. 저장 공간을 확인해 주세요. | `done-save-failed` |

- "홈으로" 버튼은 어떤 저장이 실패해도 나온다.
- 두 값은 `WrapupSummary`에 담는다. "홈으로"를 누른 직후 세션이 비워져도 문구가 바뀌지 않게 하기 위해서다.

## 5. 데이터 모델 / 콘텐츠 스키마

### 5.1 엔터티
r2 §5.1, i2 §5.1과 같다. User, Level, Situation, Lesson, Utterance, Conversation, Feedback, Progress의 구조는 바뀌지 않는다. `lesson_progress.status = 'completed'`의 **의미만** ADR-019의 완료 기준으로 바뀐다.

### 5.2 SQLite
스키마 변경과 새 마이그레이션은 없다(버전 2 유지). 이미 발화 0개로 완료된 레슨이 있더라도 고치지 않는다. 아직 실기기에 설치한 적이 없다.

### 5.3 레슨 JSON 스키마
변경 없음. 콘텐츠도 바꾸지 않는다.

### 5.4 비교 규칙: 별칭 적용 범위 (동기화, iter-02/40 §4-2)
i2 §5.4에 다음을 더한다. **코드에는 이미 들어 있어 바꿀 것이 없다.**
- `compareSentence`는 `aliases`의 키 중 **목표 문장에 연속된 단어로 들어 있는 것만** 적용한다. 나머지는 무시한다.
- 이유: 복습과 다시 말해 보기는 레슨 전체 별칭의 합집합을 넘긴다. 목표에 없는 키는 점수를 올릴 수 없고, 바르게 말한 단어만 바꿔 감점시킨다. 예: ADV-BIZ-01의 `we'd ← we had` 때문에 "I wish we had more time."이 감점된다.

### 5.5 화면 세션 상태 (zustand, 저장 안 함)
```ts
// state/lessonSession.ts
export interface WrapupSummary { created: number; minutes: number; completed: boolean; saveFailed: boolean }
saveFailed: boolean;          // start()·reset()에서 false
markSaveFailed(): void;
```
`completed`는 마무리를 시작할 때 `feedback !== null`이다.

### 5.6 자동 저장 도우미 (ADR-021)
```ts
// app/src/services/autosave.ts
/** 학습 흐름의 자동 저장. reject하지 않는다. 실패하면 undefined를 돌려주고 lessonSession.markSaveFailed()를 부른다 */
export async function autosave<T>(label: string, fn: () => Promise<T>): Promise<T | undefined>;
```
- 개발 빌드에서만 `label`을 콘솔에 남긴다. 저장하려던 내용(대화 텍스트 등)과 오류 객체는 남기지 않는다(NFR-05).

| 자리 | 저장 | 실패했을 때 |
|------|------|-----------|
| S05 `start` | `markInProgress` | 다음 단계로 이동 |
| S07 | `recordShadow` | 결과는 이미 표시됨. 그대로 진행 |
| S08 `start` | `conversations.start` | `setConversation(null)`로 두고 **기록 없이 대화 진행**. S09는 `conversationId`가 null이면 저장을 건너뛴다(지금 동작) |
| S08 턴·끝내기 | `addUtterance`, `end` | 재생·피드백 이동을 계속. 재시도 대상(`pending`)은 API 오류에만 쓴다 |
| S09 | `saveFeedback`+교정 ID 읽기, `markCompleted`, `setCorrectionRetryScore` | **각각 따로** 감싼다. 하나가 실패해도 나머지를 실행하고 피드백은 표시 |
| S10 | `applyResult` | 결과를 표시하고 다음 복습일 자리에 `review-save-failed`(문구: "기록을 저장하지 못했어요"). 다음 카드로 갈 수 있음 |
| S16 | 카드마다 `create`, `addSeconds` | 각각 감싼다. 성공한 카드 수만 센다. `recordings.clear()`가 던지는 오류도 막고, `setWrapup`은 **반드시** 부른다 |

- S08 `start`에서 `checkMic`이 예외를 던지면 문제 없음(null)으로 보고 진행한다. 실제 문제는 말하기를 누를 때 드러난다. 어떤 경로로도 "시작" 버튼이 반응하지 않는 상태로 남지 않아야 한다.

## 6. API 계약 (프록시)

i2 §6에서 아래만 바뀐다. 엔드포인트 4개, 헤더, 오류 코드표는 그대로다.

| 메서드 | 경로 | 요청 | 응답 | 오류 |
|--------|------|------|------|------|
| POST | `/v1/chat/turn` | `userText` 1~**1000**자 | 형식 변경 없음. 종료 응답 후처리 변경(아래) | 1001자부터 400 `INVALID_REQUEST` |
| POST | `/v1/chat/hint` | 변경 없음 | 변경 없음 | 변경 없음 |
| POST | `/v1/feedback` | `history`에 **`speaker: "user"`가 1줄 이상** 있어야 함 | 변경 없음 | 없으면 400 `INVALID_REQUEST` (LLM 호출 전이라 무료 한도를 쓰지 않음) |

**상한**
| 상수 | 값 | 비고 |
|------|----|------|
| `MAX_USER_TEXT` | 500 → **1000** | 프록시 `validate.ts`와 앱 `services/tutorApi.ts`에 같은 이름으로 둔다. 같은 값인지 테스트로 확인 |
| `MAX_BODY_BYTES` / `MAX_HISTORY` / `MAX_REPLY` | 32KB / 25 / 1000 | 변경 없음 (G1) |

**거부 예시**
```json
// POST /v1/feedback 요청 일부
{ "lessonId": "INT-TRV-01", "history": [ { "speaker": "ai", "text": "Good evening, front desk. ..." } ], "hintsUsed": 0 }
// 응답 400
{ "error": { "code": "INVALID_REQUEST", "message": "...", "retryable": false } }
```

**턴 응답 후처리** (`handlers/turn.ts`, i2 §6의 3번을 대체)
1. 한글이 있으면 1회 재시도, 1000자를 넘으면 502 (지금과 같음).
2. `final` 턴이면 `shouldEnd = true`로 고정하고 `stripTrailingQuestion`을 적용한다 (지금과 같음).
3. `final`이 아니고 `shouldEnd = true`면 `stripTrailingQuestion`을 적용한다. 그래도 물음표로 끝나면(질문 한 문장뿐이면) **응답은 그대로 두고 `shouldEnd = false`** 로 바꾼다.
4. `shouldEnd = false`면 응답을 손대지 않는다.

| 턴 (max 12) | 모델 응답 | 앱이 받는 값 |
|----|------|------|
| 5 | "Enjoy your stay! Anything else?", true | "Enjoy your stay!", true |
| 5 | "Anything else I can help with?", true | 그대로, **false** |
| 5 | "What's your room number?", false | 그대로, false |
| 12 | "Anything else?", false | 그대로, true (지금과 같음) |

**배포 순서**: 프록시 먼저, 앱 나중. 옛 프록시는 500자를 넘는 발화를 400으로 거부한다.

## 7. AI 튜터 프롬프트 템플릿 위치·구성

위치와 파일 구성은 r2 §7과 같다. `principles.json`의 `version`을 `2026-12-25.2`로 올린다. 아래 문구를 그대로 쓴다.

**`principles.json` → `common`** (바뀌는 두 항목의 전체 문장)
```text
2. Let the user talk more: your reply should not be longer than twice the user's last message (beginner level may always use 1-2 sentences). End every turn with something the user can respond to (a question or an offer), except in the reply that ends the conversation (see 8).

8. Ending: when all success criteria are met, or the maximum number of turns is reached, end naturally with a short goodbye that fits the scene and set "shouldEnd" to true. In that reply, do not ask a question and do not make a new offer. If you still need an answer from the user, keep "shouldEnd" false.
```

**`turn.system.ts` ⑦절**: `[open]`과 `[closing]`의 마지막에 한 줄을 더한다. `[final]`은 그대로다.
```text
If you end the conversation in this reply ("shouldEnd": true), say only a short goodbye with no question.
```

**실키 점검 (`eval-live.ts`)**
- 사례 1개 추가: INT-TRV-01 4번째 턴, 사용자 발화 `"That's fine, I'll take the smaller room. Thank you so much for your help. Good night."`
- 후처리를 거친 값만 보면 항상 통과한다. 그래서 `LlmProvider`를 감싸 **모델의 원본 응답**을 함께 받아, 원본이 `shouldEnd=true`이면서 물음표로 끝나는지 검사한다. 12턴 사례에도 같은 검사를 더한다.
- 이 턴에 모델이 끝내지 않으면(`shouldEnd=false`) 실패로 세지 않고 출력에만 적는다. 정상 실행이면 요청은 9회다.

## 8. 상용화 확장 포인트 (인터페이스만)
(인증, 사용량 측정·한도, 결제 연동 지점, AI 제공자 어댑터)

`LlmProvider`, `Authenticator`, `UsageMeter`, `Entitlements`, `ContentSource`, `TtsEngine`, `SttEngine`은 그대로다. 새 확장 지점은 만들지 않는다.

### 8.1 바뀌는 내부 인터페이스
```ts
// services/context.tsx
export interface RecordingsService {
  dirUri(): string | undefined; clear(): number; play(uri: string): void;
  stop(): void;                 // 추가. 이미 있는 stopRecordingPlayback 연결. 재생 중이 아니면 아무 일도 없음
}
// services/tutorApi.ts
export const MAX_USER_TEXT = 1000;   // proxy/src/validate.ts 와 같은 값
// components/useRoleplayLoop.ts 에 추가
noTurns: boolean;               // 발화 0개 종료 안내 표시
dismissNoTurns(): void;
leave(): void;                  // 피드백 없이 S16으로
tooLong: boolean;               // draft.trim().length > MAX_USER_TEXT
```
`end("user_end")`는 `turns === 0`이면 끝내지 않고 `noTurns = true`로 둔다. 다른 종료 사유는 항상 발화가 1개 이상이다.

### 8.2 재생과 마이크 규칙 (ISS-027)
원칙은 하나다: **마이크가 열려 있는 동안 스피커에서 소리가 나지 않는다.** "재생"은 TTS와 "내 목소리 듣기"를 모두 뜻한다.

| 시점 | 동작 | 화면 |
|------|------|------|
| 말하기를 누름 | `tts.stop()`, `recordings.stop()` 뒤 `listen()` | S07, S10 |
| 듣는 중 | 재생 버튼 비활성 (`review-listen`, `shadow-listen`) | S07, S10 |
| 다른 문장·카드로 이동, 다음 단계, 복습 끝 | 재생을 모두 멈춤 | S07(`go`, `finish`), S10(`next`, `finish`) |
| 화면이 사라짐 | 듣기 `cancel()` + 재생을 모두 멈춤 | S07, S10 |
| "내 목소리 듣기"를 누름 | `tts.stop()` 뒤 재생 | S07 |
| "원어민 듣기"를 누름 | `recordings.stop()` 뒤 재생 | S07 |

- S07의 "녹음 중 원어민 듣기"는 겹쳐 말하기로 쓸 수도 있지만 막는다. REQ-006의 순서는 듣기 → 말하기이고, 정답 음성이 채점되는 문제가 복습과 똑같이 생긴다.
- `push`로 다음 화면에 가면 이전 화면은 사라지지 않는다. 그래서 `finish`에서도 직접 멈춰야 한다.
- S08은 이미 상태 전이로 막고 있고, S09는 재생 기능이 없다.

### 8.3 기기 내 인식 전환 (ADR-023, 조건부 — 지금 구현하지 않음)
**M-13 절차와 판정.** 기기 언어를 한국어로 두고 비행기 모드에서 따라 하기를 한 번 한다. 실패하면 온라인에서 한 번 더 하고, 기기 언어를 영어로 바꿔 비행기 모드에서 반복한다.

| 한국어 + 비행기 모드 | 영어 + 비행기 모드 | 판정 |
|------|------|------|
| 인식됨 | (필요 없음) | 문제 없음 → ISS-033 기각 제안 |
| "인터넷 연결 필요" | 인식됨 | **적용** (경우 ①: 영어는 되는데 한국어 기준으로 막힘) |
| "인터넷 연결 필요" | "인터넷 연결 필요" | 영어도 미지원. 지금 동작이 맞음 → 기각 제안 |
| 권한이 켜져 있는데 "마이크 권한이 필요해요" (온라인에서도 같음) | 무관 | **적용** (경우 ②: G7) |

**적용할 때의 규칙** (`DeviceStt` 안에서만 바꾼다. 화면과 인터페이스는 그대로다)
1. 인스턴스에 `enOnDevice: boolean | null`(처음 null)을 둔다. 시작할 때 `requiresOnDeviceRecognition = enOnDevice ?? true`.
2. 결과가 오기 전에 `not-allowed` 오류가 왔고 메시지에 `On-device recognition is unavailable`이 있으면 미지원으로 본다. `onError`를 부르지 않고 `enOnDevice = false`로 기억한다.
3. 그 인식의 `end`를 받은 뒤, 같은 옵션에 `requiresOnDeviceRecognition: false`로 **한 번만** 다시 시작한다. 무음·최대 시간 타이머도 새로 잰다. 그 사이 `stop()`이나 `cancel()`이 불렸으면 다시 시작하지 않는다.
4. `capabilities().onDevice`는 `enOnDevice ?? true`를 돌려준다. 미지원을 알게 된 뒤에는 지금의 오프라인 안내가 그대로 작동한다.
5. 인식이 성공하면 `enOnDevice = true`로 기억한다. 값은 앱을 끄면 사라진다.
6. 서버 인식 고지는 첫 실행 안내에 이미 있다(REQ-017). 문구는 바꾸지 않는다.

적용 여부는 orchestrator가 판정 단계에서 정하고, 그때 TASK 번호를 새로 붙인다.

### 8.4 실기기에서 재현되면 쓸 대응 (ISS-011·014)
코드는 끝났으므로 이번에 고치지 않는다. 재현되었을 때 다시 설계하지 않도록 방향만 정한다.

| ISS | 재현되는 모습 | 대응 |
|-----|-------------|------|
| 011 | 폰 가로 + 키보드에서 "보내기"가 안 보임 | 입력창에 포커스가 있는 동안 보조 버튼 줄을 숨기고 입력창과 "보내기"를 한 줄에 둔다 |
| 014 | 말한 직후 AI 음성이 작거나 수화부로 나옴 | `iosCategory.mode`를 `measurement`로 되돌려 비교하고, TTS 재생 전에 `playback` 카테고리로 바꾸는 방법을 검토 |

## 9. 보안·비용

| 항목 | 이번 변경의 영향 |
|------|----------------|
| AI 키·앱 토큰·무로그·strict 검증 | 변경 없음 |
| 전송 데이터 | 텍스트만. 새 필드 없음. 긴 발화는 고쳐서 보낼 때까지 전송되지 않는다 |
| 로그 | `autosave`는 작업 이름만 남긴다. 테스트로 확인한다 |
| 비용 | 월 0원 유지. 발화 0개 피드백과 중복 힌트 요청이 없어져 무료 한도를 덜 쓴다 |
| 기기 밖으로 나가는 소리 | 변경 없음. ADR-023을 적용해도 고지한 범위(Apple 음성 서버) 안이다 |

## 10. 추적표와 TASK

### 10.1 폴더·명령 규약
폴더는 r2 §10.1과 같다. 앱 테스트는 `app/tests/{unit,component,mocks,helpers,manual}/`, 프록시 테스트는 `proxy/tests/`에 둔다.

| 목적 | 명령 (저장소 루트 기준) |
|------|----------------------|
| **앱 테스트 (판정용)** | `cd app && npm test` — TASK-071 뒤에는 옵션이 필요 없다. 새 환경 확인은 `npm test -- --no-cache` |
| 앱 타입 검사 / 콘텐츠 검증 | `cd app && npm run typecheck` / `cd app && npm run validate:content` |
| 프록시 테스트 / 타입 검사 | `cd proxy && npm test` / `cd proxy && npm run typecheck` |
| iOS 번들 확인 | `cd app && CI=1 npx expo export --platform ios --output-dir <임시 폴더>` |
| 실키 점검 / 실기기 실행 (수동) | `cd proxy && npm run eval:live` / `cd app && npx expo run:ios --device` |
| **개발 완료 기준** | 앱 테스트·타입·콘텐츠, 프록시 테스트·타입 — 5개 모두 exit 0 |

- 준비: 앱 테스트는 `app/`의 `npm install`만, 프록시 테스트는 `proxy/`의 `npm install`만 필요하다.
- 시작 기준선 [확인]: 앱 424/429, 프록시 123/123. 실패 5건은 TC-008-21, TC-011-21, TC-013-20, TC-014-20·21이다.

**jest 설정** (`app/package.json`의 `jest`)
```json
"testTimeout": 30000,
"globalSetup": "<rootDir>/tests/globalSetup.js"
```
`globalSetup.js`는 `process.env.TZ = "Asia/Seoul"`만 한다. 테스트 도우미 `app/tests/helpers/proxy.ts`의 `loadProxy()`는 `app/node_modules/.bin/esbuild`에 `NODE_PATH=app/node_modules`를 주어 `proxy/src`를 묶는다.

**설계가 바뀌어 고쳐야 하는 기존 테스트.** 아래 목록만 고칠 수 있다. 그 밖의 기존 테스트가 깨지면 구현을 고친다. tester는 5단계에서 이 변경을 다시 확인한다.

| 파일 | 고칠 내용 | 이유 |
|------|----------|------|
| `app/tests/component/tester-iter02.test.tsx` | TC-008-21의 전제를 `toBeGreaterThan(500)`으로(기대 결과는 그대로). `loadProxy`를 `helpers/proxy.ts`로 옮겨 사용 | ADR-017(G2), ADR-024 |
| `app/tests/component/roleplay.test.tsx` | "대화 끝내기 → user_end", "힌트 사용 수 증가…" 두 테스트에서 `rp-end`를 누르기 전에 발화 1턴 추가 | ADR-019(G3) |
| `app/tests/helpers/services.tsx` | `recordings.stop` 목 추가 | §8.1 |
| `proxy/tests/router.test.ts` | "userText 500자 초과" 501 → 1001자 | ADR-017 |
| `proxy/tests/tester-iter02.test.ts` | "500자 200 / 501자 400" → 1000 / 1001 | ADR-017 |
| `proxy/tests/iter02.test.ts` | 프롬프트 버전 기대값 | §7 |
| `proxy/tests/__snapshots__/prompts.test.ts.snap` | 스냅숏 갱신. 바뀐 줄이 §7의 문구뿐인지 dev-report에 적는다 | §7 |

### 10.2 추적표: ISS → 설계 요소 → TASK
| ISS / 동기화 | 설계 요소 | TASK |
|-------------|----------|------|
| **ISS-011** (S2) | §8.4, 체크리스트 보강 | 082 + 이월 068 (M-23·24) |
| ISS-026 | ADR-017, §4.2, §6 | 069, 074 |
| ISS-030 | ADR-018, §4.5 | 080 |
| ISS-031 | ADR-019, §4.1, §4.7, §6 | 069, 075 |
| ISS-027 | §8.2 | 078, 082 (M-31) |
| ISS-032 | ADR-020, §4.6 | 079 |
| ISS-033 | ADR-023, §8.3 | 082 (M-13 절차). 코드 TASK는 판정 뒤 |
| ISS-025 | ADR-024, §10.1 | 071 |
| ISS-014 | §8.4, 체크리스트 | 082 + 이월 068 (M-27·28) |
| ISS-028+038 | §4.3 | 076 |
| ISS-029+035 | ADR-021, §5.6 | 072, 073 |
| ISS-034 | ADR-022, §6 후처리, §7 | 070 |
| ISS-036 | §4.4 | 077 |
| ISS-037 | S12 로컬 날짜 | 081 |
| 동기화 (40 §4-2) | §5.4 | 문서 반영으로 끝 (코드 변경 없음) |

**REQ·NFR 회귀 범위** (새 REQ 없음 — r2 §10.2 매핑 유지)
| REQ / NFR | 이번에 영향을 주는 TASK |
|-----------|----------------------|
| REQ-001, 002, 005, 007 | 없음 (회귀만) |
| REQ-003, 004 | 072, 075 |
| REQ-006 | 072, 078 |
| REQ-008, 009, 018 | 069, 073, 074, 075, 077, 078 |
| REQ-010 | 070 |
| REQ-011 | 076, 077 |
| REQ-012 | 069, 072, 075, 079, 080 |
| REQ-013, 014 | 072, 078, 079 |
| REQ-015 | 072, 075, 079, 081 |
| REQ-016 | 079, 080 (설명 표시 규칙 유지) |
| REQ-017 | 없음 (회귀만) |
| REQ-019 | 069, 073 |
| NFR-01, 03 | 이월 068 (실기기) |
| NFR-02 | 077, 082 |
| NFR-04, 05 | 069, 072 (로그) |
| NFR-06, 07, 09 | 없음 (회귀만) |
| NFR-08 | 082 (M-13) |

### 10.3 TASK 목록 (iter-02에 이어 069부터)
공통 완료 기준: 해당 폴더의 타입 검사 통과, §10.1 목록 밖의 기존 테스트가 깨지지 않음. 새 테스트는 해당 폴더의 `npm test`로 실행한다. TASK 하나는 반나절 이하다.

| TASK ID | 내용 | 관련 REQ/ISS | 의존 | 완료 기준 |
|---------|------|-------------|------|----------|
| TASK-069 | 프록시 계약: `MAX_USER_TEXT` 1000, 피드백 `history`에 사용자 발화 필수 | ISS-026, 031, REQ-008, 012 | — | 테스트: 발화 1000자 200 / 1001자 400. AI 줄만 있는 피드백 요청은 400이고 `FakeProvider` 호출 0회. 레슨 9개에서 발화 1000자·AI 1000자의 12턴 피드백 본문이 32KB 미만 |
| TASK-070 | 종료 응답: 원칙 2·8과 ⑦절 문구, 버전, 후처리 확장, `eval-live` 사례와 원본 응답 검사 (§6, §7) | ISS-034, REQ-010 | 069 | 테스트: §6 후처리 표 4행. open·closing 프롬프트에 추가 문장 있음. 스냅숏 갱신. `eval:live`는 키가 없으면 exit 2 |
| TASK-071 | 테스트 환경: jest `testTimeout`·`globalSetup`, `tests/helpers/proxy.ts`, `app/README.md`의 명령·준비 안내 | ISS-025 | — | `cd app && TZ=UTC npm test -- --no-cache`에서 시간 초과 0건이고 실패는 아직 고치지 않은 알려진 테스트뿐. `proxy/node_modules`를 잠시 다른 이름으로 바꾸고 `npx jest tests/component/tester-iter02`를 돌려도 `loadProxy`가 동작(확인 뒤 되돌림, 결과를 dev-report에 기록) |
| TASK-072 | `autosave`와 `saveFailed`, S05·S07·S09·S10·S16 적용 (§5.6, §4.7의 저장 실패 안내) | ISS-029, 035, REQ-004, 006, 012~015 | — | TC-013-20 통과. 표의 자리마다 저장이 실패하는 테스트: S05는 이동, S09는 `saveFeedback`이 실패해도 피드백 표시와 완료 기록, S10은 결과·안내·다음 카드, S16은 카드 1장 실패 시 나머지 저장과 `done-save-failed`. 저장 내용이 `console`에 나오지 않음 |
| TASK-073 | `useRoleplayLoop`에 `autosave` 적용, `start`가 막히지 않게 | ISS-035, REQ-008, 019 | 072 | 테스트: 대화 생성 실패 → 시작 대사 재생, 턴 진행, 피드백까지 이동. 응답 저장 실패 → 재생 계속, "다시 시도"가 나오지 않음. `end` 저장 실패 → S09로 이동. `checkMic` 예외 → 시작됨. TC-009-20~24 통과 |
| TASK-074 | 긴 발화: 앱 상수, 편집창 열기, 길이 안내, `maxLength` 제거 (§4.2) | ISS-026, REQ-008, 009, 018 | 069, 071, 073 | TC-008-21 통과. 테스트: 1001자 인식 → 요청 0회, 편집창에 전체 문장, "보내기" 비활성과 `rp-too-long`. 1000자로 줄이면 전송되고 `edited`·`stt_raw` 저장, 턴 수 1. 취소하면 다시 말할 수 있음. 텍스트 모드도 같은 제한. 앱과 프록시의 `MAX_USER_TEXT`가 같음 |
| TASK-075 | 발화 0개 종료: `noTurns`·`leave`, 완료 기준, S16 `done-incomplete` (§4.1, §4.7) | ISS-031, REQ-003, 012, 015 | 069, 072, 073 | 테스트: 시작 대사 재생 중·듣는 중·대기 중에 끝내기 → 안내, 피드백 요청 0회, 이동 없음. 계속하기 → 말할 수 있음. 나가기 → `/done`, 레슨 상태는 `in_progress`, 최근 대화 0건, 따라 하기 카드와 학습 시간은 저장. 발화 1개면 지금처럼 피드백. S09는 이력에 사용자 발화가 있을 때만 `markCompleted` |
| TASK-076 | 힌트 순번과 대기 표시 (§4.3) | ISS-028, 038, REQ-011 | 073 | TC-011-21 통과. 테스트: 요청 중 버튼 비활성·`rp-hint-loading`, 두 번 눌러도 요청 1회·횟수 1. 늦은 **실패**도 대체 힌트를 띄우지 않음. 새 턴에서 힌트를 다시 요청할 수 있음 |
| TASK-077 | S08 태블릿 안내 위치 (§4.4) | ISS-036, NFR-02, REQ-008, 011 | 074, 075, 076 | 테스트(1180×820): `rp-error-*`·`rp-empty`가 `rp-transcript` 안에 있음. `rp-hints`는 오른쪽 칸에서 목표보다 앞. 힌트가 나오면 `scrollTo({y: 0})` 호출. 폰 배치 테스트는 그대로 통과 |
| TASK-078 | 재생·마이크 규칙 (§8.2): `RecordingsService.stop`, S07, S10 | ISS-027, REQ-006, 014, 018 | 072 | TC-014-20·21 통과. 테스트: S10 재생 중 이탈·다음 카드 → `tts.stop`. S07 재생 중 다음 문장·다음 단계 → 정지, 녹음 중 `shadow-listen` 비활성, "내 목소리" 재생 중 재녹음 → `recordings.stop`이 `listen`보다 먼저 |
| TASK-079 | `FeedbackParts`, S13 전체 항목, S13 제목, S11 출처 제목 (§4.6) | ISS-032, REQ-013, 015, 016 | 072, 075 | 기존 `feedback.test`·`progress.test`가 **수정 없이** 통과. 테스트: S13에 조건 설명·인용·잘한 점 인용·자연스러운 표현(INT 있음, BEG 대화 없음)·레슨 제목. 같은 피드백을 S09와 S13에 넣으면 조건·교정·잘한 점 문구가 같음(뜻 줄 제외). 없는 레슨이면 ID로 표시되고 오류 없음. S11에 레슨 제목 |
| TASK-080 | "다시 말해 보기" 가리기 (§4.5) | ISS-030, REQ-012 | 079 | 테스트(폰·태블릿): 말하는 동안 원문·고친 문장·자연스러운 표현·설명이 화면에 **없고** 뜻만 있음. 뜻이 빈 문자열이거나 한글이 없으면 원문과 안내, 고친 문장은 없음. 결과·빈 인식·권한 거부 뒤에는 다시 보임. 다른 카드는 그대로 |
| TASK-081 | S12 날짜를 `localDay(new Date(startedAt))`로 | ISS-037, REQ-015 | 071 | 테스트: `2026-12-24T23:00:00Z`(한국 12월 25일 08:00)에 시작한 대화가 `2026-12-25`로 표시. `TZ=UTC npm test`에서도 통과 |
| TASK-082 | `device-checklist.md` 보강 (§10.4). 문서 작업만이며 실기기는 필요 없다 | ISS-011, 014, 027, 033, 036, NFR-02, 08 | 074~080 | §10.4의 항목이 모두 체크리스트에 있음. 바뀐 화면 동작(버튼 이름, 안내 문구)과 일치. 점검 **수행**은 이월 TASK-068 |

**TASK 수: 14개** (069~082). 모두 실기기·실키 없이 끝낼 수 있다. 권장 순서:
1. 서로 독립: 069, 071, 072
2. 프록시: 070
3. 역할극: 073 → 074 → 075 → 076 → 077 (같은 파일이라 순서대로)
4. 피드백·기록: 079 → 080, 그리고 078, 081
5. 마감: 082, 전체 테스트

### 10.4 이월 TASK와 실기기 점검 보강
**이월 (환경 대기, 새 번호 없음)**: TASK-068의 점검 수행, TASK-003·020·021·022·024·029·037·046·047의 수동 기록. 완료 기준은 앞 문서 그대로다. **[5] 테스트 전까지 환경이 없으면 ISS-011을 닫을 수 없다.**

| 수동 항목 | 바꾸거나 더할 내용 | 관련 |
|------|------|------|
| M-06 | 다음 문장으로 넘어가자마자 바로 녹음 → 결과가 끊기지 않음 | iter-02/40 §5 |
| M-13 | §8.3의 절차와 판정표. 기기 언어와 iOS 버전 기록 | ISS-033 |
| M-21 | 조기 종료 사례의 원본 응답 확인, 502 빈도 기록 | ISS-034 |
| M-24 | 폰 가로에서 **"보내기"까지** 보이는지. iPad 가로 + 키보드에서 오류·"다시 시도"·힌트가 보이는지 | ISS-011·036 |
| M-26 | 45~60초 말하기 → 대화가 이어짐("실패 예상" 문구 삭제) | ISS-026 |
| M-31 | 복습에 더해, 따라 하기에서 "원어민 듣기"·"내 목소리 듣기" 직후 바로 말하기 | ISS-027 |
| M-32 (신규) | 피드백 "다시 말해 보기": 뜻만 보고 말할 수 있음, 3초 무음 대기가 답답하지 않은지 기록 | ISS-030 |
| M-33 (신규) | 시작 대사만 듣고 끝내기 → 안내 → 나가기 → 홈에 "미완료" | ISS-031 |

## 11. 열린 질문 / [가정]

**사람 확인이 필요한 항목** (모두 개발을 막지 않는다)
| # | 항목 | 기본값 |
|---|------|--------|
| Q1 | 환경 준비 일정 (Xcode 26.4+·CocoaPods·Apple 계정, Gemini 키, Cloudflare) | 준비 전에는 이월 TASK와 수동 항목을 "환경 대기"로 둔다. 목표 2(S2 = 0)와 4는 이 준비 없이 채울 수 없다 |
| Q2 | D4: iPhone·iPad의 iOS 버전 | 설치 16.4, 기능 보장 17 유지 |
| Q3 | ISS-022·023 보류 동의 | 보류 유지 |

**orchestrator 참고**
- ISS-033은 M-13을 하기 전에는 닫을 수 없다. 코드 변경이 필요하면 §8.3으로 바로 TASK를 만들 수 있다.
- 완료 기준(ADR-019)은 REQ-003·015의 수용 기준 문구를 바꾸지 않는다. "레슨 1개를 마친 상태"의 뜻을 정한 것이라 게이트 A는 필요 없다고 보았다.

**[가정] 목록**
1. 60초 발화는 1000자 안에 들어온다(단어당 약 5.5자). 넘으면 고치기 창이 받는다.
2. 한국어로 말하거나 의미 없는 발화도 1개로 센다. 내용은 판단하지 않는다.
3. "다시 말해 보기"에서 빈 인식으로 끝나면 정답을 다시 보여 준다. 숨긴 채로 두는 것보다 단순하고, 다시 누르면 또 가려진다.
4. 인용이 검사에서 걸러진 "잘한 점" 설명은 계속 표시한다. 발화가 1개 이상이면 근거가 있을 수 있고, 지우면 REQ-012의 "잘한 점 1개"를 지킬 수 없다. 실제 품질은 M-21에서 본다.
5. 한국어로 1000자 가까이 12턴을 입력하면 본문이 32KB를 넘을 수 있다(최대 53KB). 영어 연습 앱에서 생기기 어려워 상한을 올리지 않았다. 넘으면 지금처럼 대화를 마친다.
6. 한국어와 영어의 기기 내 인식 지원이 다를 수 있다는 점은 확인되지 않았다(M-13).
7. 저장 실패는 드물고, 마무리에서 한 번 알리는 것으로 충분하다.
8. iter-02의 [가정] 1~8·10은 그대로다. 9("피드백을 받지 못한 레슨은 완료가 아님")는 ADR-019로 확정했다.

**ACCEPTANCE 자체 점검**
- [x] scope의 모든 REQ/ISS가 추적표에 매핑 — ISS 16건과 동기화 1건이 §10.2에 있음. REQ-001~019·NFR-01~09는 회귀 범위 표에 있음
- [x] ADR ≥ 6개 — 기존 16개 유지, 신규 8개(ADR-017~024)
- [x] 구성도(§3)·화면 목록(§4)·데이터 모델(§5)·API 계약(§6) 존재
- [x] TASK 14개마다 완료 기준, 테스트 실행 명령(§10.1) 명시
- [x] frontmatter 완성, status: ready
