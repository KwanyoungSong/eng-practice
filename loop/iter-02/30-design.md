---
doc_id: iter-02/30-design
stage: design
iteration: 02
author_agent: architect
inputs: [iter-01/20-prd (r2), iter-01/21-lessons, iter-01/30-design (r2), iter-01/40-dev-report, iter-01/50-test-report, iter-01/60-review, iter-01/70-iteration-summary, loop/STATUS, loop/BACKLOG]
status: ready            # draft | ready | approved | rejected | blocked
next_agent: developer
issues_closed: []
issues_opened: [ISS-025]
updated: 2026-12-25
---

# 30. 기술 설계 (iter-02 개정)

> **읽는 법**: 이 문서는 `loop/iter-01/30-design.md`(r2, 이하 "r2")에서 **바뀐 부분만** 적는다. 여기 없는 내용은 r2가 그대로 유효하고, 둘이 다르면 이 문서가 우선한다.
> **표기**: `[가정]` = 실기기·실키 없이 정한 값(§11에 모음). `[확인]` = 2026-12-25에 이 저장소의 코드·설치된 모듈 소스·테스트 실행으로 확인한 사실.
> **planner가 볼 곳**: §5.5(콘텐츠 패치 형식)와 §7.2(closingPrompt 시점).

## 1. 이번 반복 범위 (REQ / ISS)

| 구분 | 항목 |
|------|------|
| 새 REQ | 없음. REQ-001~019, NFR-01~09는 iter-01 구현을 유지하고 회귀 검증한다 |
| P0 (S2) | ISS-006, ISS-011 |
| P1 (S3) | ISS-003, 007, 008, 009, 010, 012, 013, 014, 015, 016 |
| P2 (S4) | ISS-002, 004, 005, 017, 018, 019, 020, 021, 024 |
| 설계 동기화 | 40-dev-report §4의 2~7항 (§1.1) |
| 범위 밖 | ISS-022·023(보류), ISS-025(이번에 등록, 처리 결정 전), REQ-020~027, -02 레슨, Android |

### 1.1 설계 동기화 결과 (70-iteration-summary §3.1)
| 항 | 결정 | 반영 위치 |
|----|------|----------|
| 2 | 승인. 프록시 테스트는 `@cloudflare/vitest-plugin`(`cloudflareTest`)을 쓴다 | §10.1 |
| 3 | 승인. 앱 목은 `app/tests/mocks/` + jest `moduleNameMapper` | §10.1 |
| 4 | 승인. SQLite 목은 Node 내장 `node:sqlite` | §10.1 |
| 5 | 승인. 마이그레이션은 TS 문자열 파일(`migrations/NNN_*.ts`) | §5.2 |
| 6 | 명시. Gemini `contents` 맨 앞의 합성 user 메시지 `SCENE_START` | §7.1 |
| 7 | 추가한다. `correction.meaning_ko` 컬럼(마이그레이션 002) | §5.2, TASK-065 |

### 1.2 이번에 확인한 사실 (설계 근거)
| # | 사실 [확인] | 영향 |
|---|------------|------|
| F1 | iOS 음성 인식 모듈을 `continuous` 없이 쓰면 iOS 17 이하는 마지막 결과 뒤 3초에, **iOS 18 이상은 짧게 쉬기만 해도**(final과 비슷한 결과가 오는 즉시) 인식을 끝낸다. 앱의 5초 타이머는 말을 시작한 뒤에는 작동할 기회가 없다 | 자동 전송과 합치면 말하다 만 문장이 전송된다 → ADR-012 |
| F2 | 역할극에는 말하기를 끝내는 버튼이 없다. 듣는 중에는 마이크 버튼이 비활성이다 | NFR-03 달성에 불리하다 → ADR-011 "다 말했어요" |
| F3 | `Speech.speak()`는 네이티브 오류를 기다리지 않는다. 음성 ID가 기기에서 사라졌으면 `onError`도 **호출되지 않는다** | `onError` 연결만으로는 ISS-014가 해결되지 않는다 → ADR-012 |
| F4 | STT 모듈의 기본 오디오 세션은 이미 `playAndRecord + defaultToSpeaker + allowBluetooth`이고, mode만 `measurement`다 | ISS-014의 "카테고리 미지정" 가정은 일부 틀렸다. 바꿀 것은 mode다 |
| F5 | 제목을 지정하지 않은 라우트의 헤더 제목은 `review/index`, `lesson/[id]`로 나온다 (`renderRouter`로 재현) | ISS-012의 [가정]이 사실로 확인됐다 |
| F6 | 레슨을 마치고 `replace("/")`를 하면 홈이 스택에 **두 겹** 쌓이고 뒤로 가기로 옛 홈이 나온다. `dismissTo("/")`는 한 겹만 남는다 | ADR-014 |
| F7 | 앱 테스트는 jest 캐시가 없으면 기본 제한 5초를 넘겨 **14건 실패**한다. 캐시가 있으면 2건(ISS-006·007)만 실패한다. `--no-cache --testTimeout=30000`도 2건만 실패한다 | 판정용 명령을 §10.1에 정했다. 근본 수정은 ISS-025로 등록 |
| F8 | `ReviewScreen`은 `aliases` 없이 비교한다. "512" 카드에 "five twelve"라고 답하면 감점된다 | ISS-003과 원인이 같아 TASK-058에서 함께 고친다 |

## 2. ADR (설계 결정 기록)

r2의 ADR-001~009는 모두 유효하다. 이번에 달라진 관계만 적는다.

| r2 ADR | 이번 상태 |
|--------|----------|
| ADR-001 프레임워크(Expo), ADR-002 최소 OS, ADR-004 LLM(Gemini), ADR-006 프록시(Workers) | 변경 없음 |
| ADR-003 상태·로컬 저장 | ADR-015(설정 기본값 정책), §5.2(마이그레이션 002)로 보완 |
| ADR-005 STT/TTS | ADR-011(자동 전송), ADR-012(인식 종료·재생 종료 보장)로 보완 |
| ADR-007 콘텐츠 형식 | ADR-013(와일드카드), §5.5(패치 파이프라인)로 보완 |
| ADR-008 단어 비교 | ADR-013으로 확장 |
| ADR-009 네비게이션·레이아웃 | ADR-014로 보완 |

### ADR-010 12턴 경로 계약: 이력 상한 25, 대화 단계는 프록시가 계산 (ISS-006·008)
- 맥락: r2 §6의 "history 24개(12턴×2)"가 시작 대사를 빼먹어 12턴 대화의 피드백이 400으로 거부된다. 마무리 유도 대사는 마지막 응답에만 들어가 사용자가 답할 수 없다.
- 선택지: (a) 상한만 25로 올림 (b) 앱이 이력을 잘라 보냄 (c) 상한을 식으로 정의하고, 대화 단계(진행·마무리 유도·마지막)를 프록시가 `turnIndex`와 `maxTurns`로 계산.
- 결정: **(c)**. `MAX_HISTORY = 1 + MAX_TURNS × 2 = 25`. 단계 규칙은 §7.2에 있다. 턴 요청에 새 필드는 없다(이미 `turnIndex`와 `scenario.maxTurns`를 보낸다).
- 결과·트레이드오프: 상수가 식이라 `MAX_TURNS`를 바꿔도 다시 어긋나지 않는다. (b)는 피드백 근거가 되는 앞쪽 발화를 잃어서 버렸다. 프롬프트가 턴마다 달라지지만 배포는 `wrangler deploy`만으로 끝난다.

### ADR-011 역할극 음성 입력: 인식 즉시 자동 전송 + 1.5초 고치기 창 (ISS-016)
- 맥락: 지금은 매 턴 "보내기"를 눌러야 한다. REQ-008("발화가 끝나면 … 응답")과 r2 §3 시퀀스에 어긋난다. REQ-009의 "고치기"는 남아 있어야 한다.
- 선택지: (a) 1.5초 기다린 뒤 전송 (b) "확인 후 전송" 유지, PRD에 명시 (c) **즉시 전송하고 응답을 최소 1.5초 붙잡아 두며, 그 사이 고치기 허용**.
- 결정: **(c)**. 인식이 끝나면 바로 요청을 보낸다. 응답이 오고 1.5초(`editHoldMs`)도 지나야 확정한다. 확정 전에 "고치기"를 누르면 진행 중인 응답을 버리고 고친 문장을 새로 보낸다. 듣는 중에는 마이크 버튼이 **"다 말했어요"**(인식 종료)로 바뀐다.
- 결과·트레이드오프: LLM 왕복과 고치기 창이 겹쳐서 (a)보다 지연이 짧다(NFR-03 중간값 ≤3초에 유리). 프록시가 무상태(ADR-006)라 응답을 버려도 서버에 남는 것이 없다. 단점은 고칠 때마다 LLM 요청을 1회 더 쓰는 것이다. **REQ-008·009의 문구를 바꾸지 않으므로 planner 확인과 게이트 A 재통과는 필요 없다.**

### ADR-012 음성 엔진: 인식 종료는 앱이 정하고, 재생은 반드시 끝난다 (ISS-014·016·021)
- 맥락: F1(인식이 너무 일찍 끝남), F3(재생 오류가 전달되지 않음), F4(오디오 mode). 화면을 떠날 때 `stop()`을 부르면 그때까지 인식한 조각이 결과로 처리된다.
- 선택지: (a) 모듈 기본값 유지, 콜백만 연결 (b) `continuous: true`로 바꾸고 종료·합치기·타임아웃을 어댑터가 책임짐.
- 결정: **(b)**, 상세 규칙은 §8.1.
  - STT: `continuous: true`. 종료 조건은 버튼 / 무음 / 60초다. 말하기 전 무음은 5초(REQ-018). 말한 뒤 무음은 기본 5초이고, 종료 버튼이 없거나 대화 흐름이 중요한 곳(역할극·복습·다시 말해 보기)은 3초 `[가정]`. 결과를 버리는 `cancel()`을 추가한다. `iosCategory`의 mode를 `default`로 지정한다 `[가정]`.
  - TTS: `onDone`·`onStopped`·`onError`·안전 타임아웃 중 먼저 온 것 하나로 끝낸다. 기기에 없는 음성 ID는 빼고 기본 음성으로 읽는다.
- 결과·트레이드오프: iOS 버전에 따른 차이를 어댑터 한곳이 흡수한다. 연속 인식의 결과 조각 형식은 실기기에서만 확정할 수 있다. 그래서 상수 `STT_CONTINUOUS` 하나로 되돌릴 수 있게 한다.

### ADR-013 단어 비교 와일드카드: 별도 필드 `wildcards` (ISS-003)
- 맥락: "Jihoon 자리에 아무 이름", "Los Angeles 자리에 아무 도시"를 `aliases`로 표현할 수 없다.
- 선택지: (a) 문장 안에 `{name}` 자리표시자 (b) **`wildcards: string[]` — 문장 속 해당 단어를 그대로 적음** (c) 이름·도시 사전.
- 결정: **(b)**. 문장(`en`)은 바꾸지 않으므로 화면 표시·TTS·원문 대조·복습 카드가 그대로 동작한다. 와일드카드 자리는 인식 단어 1~3개와 일치로 본다(비교 규칙 §5.4).
- 단어 형태 변이는 스키마를 늘리지 않고 기존 `aliases`로 처리한다. `{"iced": ["ice"]}`, `{"upfront": ["up front"]}`처럼 이미 표현할 수 있다 [확인: `applyAliases`는 여러 단어 별칭을 지원]. 참고로 BEG-DAY-01의 따라 하기 8문장에는 "iced"가 없어 지금 넣을 데이터는 없다.
- 결과·트레이드오프: 이름 자리에 엉뚱한 단어를 말해도 통과한다. 이 자리의 학습 목표가 아니므로 감수한다.

### ADR-014 화면 재진입·뒤로 가기 (ISS-012·015·002)
- 맥락: 홈이 스택에 남아 있어 데이터가 갱신되지 않고, 헤더에 영문 라우트 이름이 나오고, 레슨 단계에 뒤로 버튼이 없다(F5·F6).
- 선택지: 갱신 — (a) 화면에서 `useFocusEffect` 직접 호출 (b) **라우트 파일이 포커스 횟수를 `focusKey` prop으로 화면에 전달** (c) 전역 이벤트.
- 결정: **(b)**. 화면(`src/screens`)은 지금처럼 라우터를 모르는 상태로 둔다(컴포넌트 테스트가 라우터 없이 화면을 렌더한다). 제목은 모든 라우트에 한국어로 등록한다. 레슨 안쪽 Stack은 헤더를 보이고 `headerLeft`에 뒤로 버튼을 직접 둔다. 홈으로 갈 때는 `dismissTo("/")`를 쓴다.
- 결과·트레이드오프: 라우트 파일마다 한 줄이 늘어난다. 네이티브 자동 뒤로 버튼에 기대지 않으므로 중첩 Stack의 첫 화면(S05)에서도 버튼이 보인다.

### ADR-015 레벨 변경 시 설정: 사용자가 직접 바꾼 값은 유지 (ISS-005)
- 맥락: 지금은 레벨을 바꾸면 사용자가 고른 속도·한국어 설명까지 덮어쓴다. REQ-002는 "TTS 기본 속도가 새 레벨로 바뀐다"고 한다.
- 선택지: (a) 항상 덮어씀 (b) **직접 바꾼 값만 유지** (c) 바꿀 때마다 물어봄.
- 결정: **(b)**. DB에는 레벨 기본값과 **다르게** 고른 값만 저장한다. `setLevel()`은 `level`만 쓴다. 사용자가 고른 값이 현재 레벨 기본값과 같으면 저장된 행을 지운다(= 다시 레벨을 따라감).
- 결과·트레이드오프: REQ-002의 "기본 속도"는 기본값으로 해석한다. 직접 고르지 않은 사용자는 지금과 똑같이 동작한다. 아직 실기기에 설치한 적이 없어 기존 데이터 변환은 필요 없다.

### ADR-016 Android 흔적 정리 기준 (ISS-024)
- 결정: ① `ko.ts` 고지 문구는 "Apple 음성 서버"로 고친다(필수). ② `package.json`의 `android` 스크립트는 **삭제**한다. 구조가 아니라 실행 단축키이고, 재추가할 때 한 줄이면 된다. ③ `speech.ts`의 Android 분기는 **유지**하고 "Android는 범위 밖(ISS-001), 검증 안 함" 주석만 단다(ADR-001·002 r2). `app.json`의 `android` 블록도 유지한다.

## 3. 시스템 구성도

구성은 r2와 같다. 굵은 글씨가 이번에 바뀌는 부분이다.

```mermaid
flowchart LR
  subgraph Device[기기: iPhone / iPad]
    Route[라우트 파일<br/><b>focusKey·제목·뒤로</b>] --> UI[화면]
    UI --> Loop[<b>useRoleplayLoop</b><br/>턴 루프·자동 전송]
    Loop --> Speech[SpeechService<br/><b>cancel·연속 인식·종료 보장</b>]
    Loop --> Api[TutorApiClient]
    UI --> Cmp[compare <b>+ wildcards</b>]
    UI --> Repo[Repositories] --> DB[(expo-sqlite<br/><b>migration 002</b>)]
    UI --> Content[[번들 JSON]]
  end
  Api -- HTTPS JSON 텍스트만 --> Proxy
  subgraph CF[Cloudflare Workers Free]
    Proxy[검증 <b>history ≤ 25</b>] --> Prompt[PromptBuilder<br/><b>턴 단계·목표 표현</b>]
    Prompt --> Adapter[LlmProvider] --> Post[<b>후처리</b><br/>질문 제거·인용 검증·한글 검사]
  end
  Adapter --> GAPI[Gemini API 무료 등급]
```

**대화 턴 시퀀스 (r2 §3의 시퀀스를 대체, 음성 모드)**
```mermaid
sequenceDiagram
  participant U as 사용자
  participant A as useRoleplayLoop
  participant S as STT/TTS
  participant P as 프록시
  U->>A: 마이크 탭 (listening)
  A->>S: listen(continuous, 말한 뒤 무음 3초)
  U->>A: "다 말했어요" 탭 (또는 무음·60초)
  S-->>A: onFinal(text) — 빈 값이면 "다시 말해 주세요", 전송 안 함
  A->>A: speechEnd 기록, 자막 추가, status=sending, "고치기" 표시
  A->>P: POST /v1/chat/turn (즉시)
  alt 확정 전에 "고치기"
    U->>A: 고치기 → 진행 중 응답 버림(seq 증가), 자막 회수, 편집창
    U->>A: 보내기 → 고친 문장 전송 (고치기 창 없음)
  else 그대로 진행
    P-->>A: reply
    A->>A: 인식 종료 후 1.5초가 지났을 때 확정 → 발화 2건 저장
    A->>S: speak(reply) — onStart에서 ttsStart 기록
  end
  Note over A: shouldEnd 또는 turnIndex = maxTurns → 재생이 끝나면 /feedback
```

## 4. 화면 목록과 네비게이션

라우트 경로는 r2 §4와 같다(추가·삭제 없음). 아래는 **바뀌는 화면만** 적었다.

| 화면 ID | 이름 | 관련 REQ | 폰 레이아웃 | 태블릿 레이아웃 |
|---------|------|---------|-----------|---------------|
| S04 | 홈 | REQ-003, 014, 015 | 배치 변경 없음. 화면에 돌아올 때마다 다시 불러온다(§4.2) | 같음 |
| S05 | 레슨 시작 | REQ-004 | 배치 변경 없음. 재진입 시 복습 개수를 다시 불러온다 | 같음 |
| S07 | 따라 하기 | REQ-006, 016 | **문장의 한국어 뜻은 항상 표시**한다. REQ-016이 숨기라고 한 것은 힌트·피드백 설명뿐이고, 뜻은 학습 콘텐츠다. 녹음 중 다른 문장·다음 단계로 가면 녹음을 버리고 이동 | 같음. 목록 항목은 `ListItem` |
| S08 | AI 역할극 | REQ-008~011, 018 | **3단 고정 구조** (§4.1). 속도 토글은 두지 않는다 | 왼쪽: 자막 ScrollView(자동 스크롤) / 오른쪽: 목표·배너·힌트는 스크롤, 컨트롤은 하단 고정. 전체를 `KeyboardSafe`로 감쌈 |
| S09 | 피드백 | REQ-012, 016, 019 | 오류가 `retryable=false`면 "다시 시도"를 숨기고 "마무리"만 표시. 한국어 설명은 §4.3 규칙. "다시 말해 보기"는 탭할 때 마이크를 확인 | 같음 |
| S10 | 복습 | REQ-014, 018 | 빈 인식은 "다시 말해 주세요"(채점 안 함), 오류는 S15 또는 안내 | 왼쪽 카드 목록은 누를 수 없는 표시용(`ListRow`) |
| S11 | 복습 카드 목록 | REQ-013 | 진입 경로 추가: **S12의 "복습 카드 보기 (N장)" 버튼**. S10 "카드 없음" 화면의 버튼도 유지. 홈에는 두지 않는다(홈의 복습 버튼은 오늘 할 일만) | 같음 |
| S12 | 진도 | REQ-015, 013 | 통계 아래에 위 버튼 추가. 카드가 0장이어도 표시 | 왼쪽 칸 통계 아래 |
| S13 | 대화 기록 상세 | REQ-015, 016 | 한국어 설명은 §4.3 규칙. 교정에 한국어 뜻(`meaningKo`)이 있으면 표시. ScrollView 1개 | 2칸 유지 |
| S14 | 설정 | REQ-016 | ScrollView 1개로 합침. 음성 항목은 `ListItem` | 2칸 유지 |
| S16 | 마무리 | REQ-013, 015 | 다시 들어와도 카드 생성·시간 기록은 1회만. 저장된 요약을 표시 | 같음 |

### 4.1 S08 폰 레이아웃 (ISS-011)
```
KeyboardSafe (flex 1)
├─ 상단 고정: "내 목표" 접기 버튼 + 턴 n/12
│   └─ 펼친 목표 본문 (최대 높이 30%, 넘치면 안에서 스크롤)
├─ 자막 ScrollView (flex 1, testID rp-transcript)
│   └─ 말풍선 목록 → 배너(생각 중·다시 말해 주세요·sayThis·오류+다시 시도) → 힌트
└─ 하단 고정 컨트롤 (testID rp-controls, 최대 높이 50%, 넘치면 안에서 스크롤)
    └─ [고치기] / 입력창+보내기+취소 / 마이크·키보드 전환·힌트·자막·끝내기
```
- **자동 스크롤**: 자막 줄 수, 배너, 힌트가 바뀌면 `scrollToEnd({ animated: true })`. 자막 하나를 "자막 보기"로 여는 것은 스크롤하지 않는다.
- **키보드**: `KeyboardSafe`는 `ui.tsx`에 새로 만든다. `KeyboardAvoidingView`(iOS `behavior="padding"`)이고 `keyboardVerticalOffset`은 자기 위치를 `measureInWindow`로 잰 y값이다(이번에 레슨 헤더가 생기므로 필요하다).
- **탭 한 번으로 보내기**: S08의 모든 ScrollView에 `keyboardShouldPersistTaps="handled"`.
- **목표 자동 접기(폰만)**: 입력창에 포커스가 가거나 첫 사용자 발화를 보내면 접는다. 사용자가 다시 펼 수 있다.

### 4.2 재진입 갱신 (ISS-015)
- `src/components/useFocusKey.ts`: `useFocusEffect`로 포커스 횟수를 센다. 처음 포커스는 0을 유지하고 두 번째부터 1씩 늘린다(첫 진입 때 두 번 불러오지 않도록).
- `index`, `lesson/[id]/index`, `progress/index`, `review/cards` 라우트가 `focusKey`를 화면에 넘기고, 화면은 `useLoad`의 deps에 넣는다. `focusKey`는 선택 prop(기본 0)이다.
- `useLoad`는 다시 불러오는 동안 이전 데이터를 유지한다(지금 동작 그대로라 깜빡임이 없다).

### 4.3 한국어 설명 표시 규칙 (ISS-019)
규칙은 하나다: **`settings.koreanHelp`가 켜져 있거나, 사용자가 그 항목의 "한국어로 설명"을 눌렀으면 표시**한다. 레벨은 보지 않는다(레벨 차이는 `koreanHelp` 기본값에 이미 들어 있다).

| 항목 | 규칙 |
|------|------|
| S09·S13 잘한 점 설명, 교정 설명, 대안 표현 설명(`noCorrectionAlternative.explanationKo`) | 위 규칙. 숨겼을 때는 항목마다 "한국어로 설명" 버튼(testID `fb-ko-good`, `fb-ko-{i}`, `fb-ko-alt`) |
| "다시 말해 보기" 중의 한국어 뜻 | 항상 표시. 설명이 아니라 문제 제시다(PRD §5.3-5) |
| S07 문장 뜻 | 항상 표시 |
| S08 힌트 | 지금처럼 `koreanHelp`를 따름 |

공통 컴포넌트 `src/components/KoreanNote.tsx`(`text`, `testID`)로 만들어 S09와 S13이 같이 쓴다.

### 4.4 헤더 제목과 뒤로 가기 (ISS-012)
제목은 `src/i18n/ko.ts`의 새 묶음 `ko.titles`에 둔다.

| 라우트 | 제목 | 뒤로 |
|--------|------|------|
| `index` | 영어회화 튜터 | 없음 |
| `onboarding` / `diagnosis` / `level` | 시작하기 전에 / 레벨 진단 / 레벨 선택 | onboarding 없음, 나머지 기본 |
| `review/index` / `review/cards` | 복습 / 복습 카드 | 기본 |
| `progress/index` / `progress/conversation/[cid]` | 학습 기록 / 대화 기록 | 기본 |
| `settings` | 설정 | 기본 |
| `lesson/[id]` (루트 Stack) | — | `headerShown: false` (안쪽 Stack이 헤더 담당) |
| └ `index` / `listen` / `shadow` / `roleplay` | 오늘의 루틴 / 모범 대화 듣기 / 따라 하기 / AI 역할극 | `headerLeft`에 뒤로 버튼(testID `lesson-back`, 44pt 이상). 갈 곳이 없으면 홈으로 |
| └ `feedback` / `done` | 대화 피드백 / 마무리 | **없음** (`headerLeft: () => null`, `gestureEnabled: false`). 뒤가 끝난 대화 화면이라 막힌 길이 된다 |

- 역할극 도중 뒤로 가면 확인 없이 나간다. 그 대화는 기록 목록에 나오지 않는다(지금도 `ended_at`이 있는 대화만 표시) `[가정]`.
- 라우터 연결은 `src/services/nav.ts`의 `createNav(router)`로 분리한다. `replace("/")`는 내부에서 `router.dismissTo("/")`를 부른다(F6). 화면 코드는 바뀌지 않는다.

### 4.5 목록 항목 (ISS-020)
`ui.tsx`에 두 컴포넌트를 추가한다.
- `ListItem`: Pressable, `minHeight: theme.touch`(48), 선택 표시, `accessibilityRole` 지정 가능. S07·S09·S14·S12·S11의 목록에 쓴다.
- `ListRow`: 누를 수 없는 View. 모양은 테두리 없이 현재 항목만 굵게. S10 태블릿 목록에 쓴다.
- 폰에서 `Screen` 안에 `Screen`을 넣지 않는다. S13·S14는 내용 조각(View)을 만들고, 폰은 `Screen` 1개에, 태블릿은 칸마다 `Screen` 1개에 담는다.

## 5. 데이터 모델 / 콘텐츠 스키마

### 5.1 엔터티
r2 §5.1과 같다. 바뀐 엔터티: `Correction`(+`meaning_ko`), `Settings`(저장 규칙, ADR-015), `Lesson.shadowing[]`(+`wildcards`), `Lesson.targetExpressions[]`(`ko` 필수).

### 5.2 SQLite
- 파일 형식은 TS 문자열이다. `app/src/data/migrations/002_correction_meaning.ts`:
```sql
ALTER TABLE correction ADD COLUMN meaning_ko TEXT;
```
- 001은 고치지 않는다. 앞으로도 마이그레이션은 추가만 한다.
- `migrate()`는 **마이그레이션 1개와 `PRAGMA user_version` 갱신을 한 트랜잭션**으로 묶는다. `ALTER TABLE`은 두 번 실행하면 오류가 나므로, 중간에 앱이 꺼졌을 때 다음 실행이 막히는 것을 막기 위해서다.
- `saveFeedback`은 `meaningKo`를 저장하고(`undefined`·빈 문자열은 NULL), `get`은 값이 있을 때만 돌려준다.
- 추가하는 이유: 지금 저장하지 않으면 과거 대화의 뜻은 되살릴 수 없다. 첫 실기기 설치 전인 지금이 비용이 가장 작다.

**설정 저장 규칙 (ADR-015)** — `SettingsRepo`
| 호출 | 동작 |
|------|------|
| `setLevel(level)` | `level` 행만 쓴다 |
| `set("ttsRate" 또는 "koreanHelp", v)` | `v`가 현재 레벨 기본값과 같으면 행 삭제, 다르면 저장 |
| `getAll()` | 지금과 같음: 레벨 기본값 위에 저장된 행을 덮는다 |

예: INT에서 0.75x를 직접 고름 → ADV로 바꿈 → 0.75x 유지. BEG에서 아무것도 안 고름 → INT로 바꿈 → 1.0x.

### 5.3 레슨 JSON 스키마 변경 (r2 §5.3에 덧붙임, `schemaVersion`은 1 유지)
```ts
targetExpressions: Array<{ en: string; ko: string }>;   // ko 필수로 변경 (ISS-007)
shadowing: Array<{
  // en, ko, tipKo, aliases, splitAt 는 그대로
  wildcards?: string[];   // en 안에 있는 단어(들)를 그대로 적는다. 예 ["Jihoon"], ["Los Angeles"]
}>;
```
검증 규칙 추가(`validate:content`):
1. `targetExpressions[].ko`는 비어 있지 않고 한글을 1자 이상 포함한다.
2. `wildcards`의 각 항목과 `aliases`의 각 키는 같은 항목 `en`의 연속된 단어여야 한다(`basicTokens` 기준).
3. 같은 단어를 `wildcards`와 `aliases` 키에 함께 넣을 수 없다.
4. `modelDialogue`의 마지막 줄은 물음표로 끝나지 않는다(ISS-017 재발 방지).
5. `aiRules`에 "마무리를 유도"가 들어간 문장이 없다. 마무리 시점은 `closingPrompt`와 §7.2가 정한다.

### 5.4 비교 규칙 (`compareSentence`)
```ts
export interface CompareHints { aliases?: Record<string, string[]>; wildcards?: string[] }
compareSentence(target: string, recognized: string, aliases?: Record<string, string[]>, wildcards?: string[]): CompareResult   // 3번째 인자는 그대로, 4번째만 추가
compareHintsFor(lesson: Lesson, en: string): CompareHints     // lib/compare/hints.ts
```
- 와일드카드 구간(목표 단어 1개 이상)은 정렬에서 한 덩어리로 다루고, 인식 단어 **1~3개**(`WILDCARD_MAX_WORDS = 3`)와 짝지을 수 있다.
- 비용: 일치 −1, 와일드카드 일치 0, 치환·삭제·삽입 `BIG`(1000). 값이 같으면 와일드카드를 쓰지 않는 경로를 고른다.
- 점수: 와일드카드가 짝을 찾으면 그 구간의 목표 단어를 모두 `match`로 센다. 짝이 없으면 모두 `missing`이다. 임계값 80/60은 그대로다.
- 기대값:

| 목표 (wildcards) | 인식 | 결과 |
|------|------|------|
| I'm Jihoon from the marketing team. (`Jihoon`) | i'm minsu from the marketing team | 100 |
| 〃 | i'm min su kim from the marketing team | 100 |
| 〃 | i'm from the marketing team | 100 미만, `Jihoon` = missing, `from` = match |
| I'm flying to Los Angeles. (`Los Angeles`) | i'm flying to seoul | 100 |
| 〃 (wildcards 없음) | i'm flying to seoul | 100 미만 |

- `compareHintsFor`: `en`이 레슨의 따라 하기 문장과 같으면(`dedupeKeyOf` 비교) 그 문장의 `aliases`·`wildcards`를, 아니면 레슨 전체 `aliases`의 합집합만 돌려준다. 따라 하기·복습·다시 말해 보기가 모두 이 함수를 쓴다(F8). 복습은 카드의 `source_lesson_id`로 레슨을 찾고, 레슨이 없으면 문장만으로 비교한다. DB 변경은 없다.

### 5.5 콘텐츠 패치 형식 — planner 산출물 `loop/iter-02/21-lessons-patch.md`
`app/scripts/lesson-md.ts`가 이 파일을 읽어 iter-01 원문 위에 덮어쓴다. iter-01 문서는 고치지 않는다. **절 제목의 글자(A~D)와 표의 열 순서를 그대로 지켜야 한다.** 표 칸 안에는 `|`를 쓰지 않는다.

| 절 제목 | 표의 열 | 내용 |
|---------|--------|------|
| `## A. 목표 표현 한국어 뜻` | `레슨 ID`, `#`, `영어`, `한국어 뜻` | 레슨 9개 × 5개 = **45행**. `영어`는 원문 목표 표현과 글자까지 같아야 한다 (ISS-007) |
| `## B. closingPrompt` | `레슨 ID`, `closingPrompt` | 최소 3행: BEG-DAY-01, BEG-TRV-01, ADV-BIZ-01 (ISS-004). 다른 레슨을 적으면 원문 대사를 대체한다 |
| `## C. 모범 대화 교체` | 레슨마다 `### C. <레슨 ID>` 아래 `#`, `화자`, `영어`, `한국어 뜻` | 바꿀 레슨의 대화 **전체**(4~8줄). BEG-TRV-01, ADV-TRV-01은 필수 (ISS-017). 첫 줄은 AI 쪽이고 마지막 줄은 물음표로 끝나지 않는다. 사용자 쪽 화자 표기를 통일하면서 바뀌는 레슨도 여기에 전체를 적는다 |
| `## D. 따라 하기 동치` | `레슨 ID`, `문장 #`, `종류`, `목표 표기`, `허용 표기` | `종류`는 `wildcard` 또는 `alias`. wildcard의 허용 표기는 `-`, alias가 여러 개면 ` / `로 구분 (ISS-003) |

D절에 필요한 행: BEG-BIZ-01 #3 wildcard `Jihoon`, BEG-TRV-01 #2 wildcard `Los Angeles`, ADV-BIZ-01 #6 alias `upfront` → `up front`. 이미 코드에 있는 aliases(512, okay, we'd, two-year, fifty-two thousand, 10:40, third)는 다시 적지 않아도 된다.

**closingPrompt 작성 기준** (§7.2와 연결)
- 10번째 AI 응답에서 쓴다. 사용자는 그 뒤 두 번(11·12턴) 말할 수 있다.
- 사용자가 C4(마무리)에 해당하는 말을 하도록 이끄는 한 문장. 질문이어도 된다. 작별 인사는 넣지 않는다.
- 레벨 규칙을 지킨다(초급은 12단어 이하).

## 6. API 계약 (프록시)

r2 §6에서 아래만 바뀐다. 엔드포인트 4개, 헤더, 오류 코드표는 그대로다.

| 메서드 | 경로 | 요청 | 응답 | 오류 |
|--------|------|------|------|------|
| POST | `/v1/chat/turn` | 필드 변경 없음. `history`는 1~25줄 | 형식 변경 없음. 후처리 추가(아래) | 변경 없음 |
| POST | `/v1/chat/hint` | `history`는 0~25줄 | 변경 없음 | 변경 없음 |
| POST | `/v1/feedback` | **`targetExpressions?: [{en, ko?}]`**(최대 10) 추가. `history`는 1~25줄 | 형식 변경 없음. 후처리 강화(아래) | 변경 없음 |

**공통 상한**
| 상수 | 값 | 비고 |
|------|----|----- |
| `MAX_TURNS` | 12 | `scenario.maxTurns`, `turnIndex` 상한에도 이 상수를 쓴다 |
| `MAX_HISTORY` | `1 + MAX_TURNS * 2` = **25** | 시작 대사 1 + 12턴 × 2 |
| `MAX_REPLY` | 1000자 | AI 응답이 넘으면 `UPSTREAM_BAD_OUTPUT`(502, 재시도 가능). 다음 요청의 이력에서 400이 나는 것을 막는다 |
| `MAX_USER_TEXT` / 본문 | 500자 / 32KB | 그대로. 12턴 × (사용자 500자 + AI 400자)를 담은 피드백 요청은 레슨 9개 모두 약 16KB다 [확인] |

**`/v1/feedback` 요청 예시**
```json
{ "lessonId": "INT-TRV-01", "level": "INT", "scenario": { "...": "..." },
  "targetExpressions": [ { "en": "Would it be possible to switch rooms?", "ko": "방을 바꿀 수 있을까요?" } ],
  "history": [ { "speaker": "ai", "text": "Good evening, front desk. ..." } ], "hintsUsed": 1 }
```
- 앱은 `targetExpressions`를 **항상** 보낸다. 프록시에서만 선택 필드다. 앱(7일마다 재설치)과 프록시의 배포 시점이 다를 수 있어서다. 없으면 프롬프트에서 목표 표현 절을 뺀다.
- **배포 순서: 프록시 먼저, 앱 나중.** 옛 프록시는 모르는 필드를 400으로 거부한다.

**턴 응답 후처리** (`handlers/turn.ts`, 순서대로)
1. 한글이 있으면 1회 재시도(지금과 같음).
2. 1000자를 넘으면 502.
3. 마지막 턴(`final`)이면 `shouldEnd = true`로 고정하고 `stripTrailingQuestion(reply)`를 적용한다. 끝에서부터 `?`로 끝나는 문장을 지우되 문장이 1개만 남으면 멈춘다. LLM을 다시 부르지 않으므로 지연이 늘지 않는다.

**피드백 후처리** (`handlers/feedback.ts`, ISS-018)
1. 인용 검사 `isQuoteOf(quote, userTexts)`: 정규화한 **단어 배열**이 사용자 발화 하나 안에 연속으로 나와야 한다. 그리고 인용이 3단어 이상이거나 그 발화 단어 수의 50% 이상이어야 한다. `criteria[].quote`, `goodPoint.quote`, `corrections[].original`에 모두 적용한다.
   - 통과: "Hot, please."(발화 전체), "I want change room." / 거부: "I", "room"(8단어 발화의 일부), "art"("start"의 일부)
2. `corrected`나 `natural`이 비었거나 한글이 있으면 그 교정을 뺀다.
3. `noCorrectionAlternative.en`에 한글이 있으면 null로 본다. 교정이 0개이고 대안도 없으면 지금처럼 502.
4. 검사로 걸러낸 **뒤에** 3개로 자른다(지금과 같은 순서).

**앱의 오류 처리 (S09)**: `retryable`이 true일 때만 "다시 시도"를 보인다. false면 문구와 "마무리" 버튼만 보인다. 서버가 준 `retryable` 값을 그대로 쓰고 코드별로 따로 판단하지 않는다.

## 7. AI 튜터 프롬프트 템플릿 위치·구성

위치와 파일 구성은 r2 §7과 같다. 프롬프트를 바꾸므로 `principles.json`의 `version`을 `2026-12-25.1`로 올린다.

### 7.1 `contents` 계약 (동기화 6항)
- Gemini의 `contents`는 user로 시작해야 한다. 이력의 첫 줄이 AI(시작 대사)면 맨 앞에 합성 user 메시지 `SCENE_START = "(The scene starts. Begin in character.)"`를 넣는다.
- 이 메시지는 프록시 안에서만 존재한다. 앱의 요청·응답·저장·피드백 이력에는 나오지 않고 `MAX_HISTORY`에도 세지 않는다.
- 위치: `build.ts`의 `historyToContents`. 다른 제공자를 붙일 때 필요 없으면 그 어댑터에서 뺀다.

### 7.2 턴 단계 (ISS-008)
`turnPhase(turnIndex, maxTurns)`를 `prompts/phase.ts`에 순수 함수로 둔다.

| 단계 | 조건 | maxTurns=12일 때 |
|------|------|-----------------|
| `final` | `turnIndex >= maxTurns` | 12 |
| `closing` | `turnIndex >= maxTurns - 2` | 10, 11 |
| `open` | 그 외 | 1~9 |

`turn.system` 템플릿의 ⑦번 절을 **항상** 넣는다. 문구는 아래 그대로 쓴다(`{n}`, `{max}`, `{closingPrompt}` 치환).
```text
[open]
# 7. Turn status
This is turn {n} of {max}. Keep the scene going unless all success criteria are already met.

[closing]
# 7. Wrap-up turn
This is turn {n} of {max}. The scene must end by turn {max}.
If the user has not finished the goal and closed the conversation yet, lead them to wrap up now with this line or a natural variation of it: "{closingPrompt}"
If you already said that line, do not repeat it; respond naturally and help the user close the conversation.
Do not say goodbye first unless the user has already done so.

[final]
# 7. Final turn
This is turn {max} of {max}, the last turn. React briefly to what the user said, then end with a short goodbye that fits the scene.
Do not ask a question and do not make a new offer. This overrides every rule above about ending with a question.
Set "shouldEnd" to true.
```
- 레슨 `aiRules`에 들어 있던 "10턴이 되도록 C4가 없으면 AI가 …로 마무리를 유도"와 INT-TRV-01의 "최대 12턴, …" 문장은 JSON을 만들 때 뺀다(`trailingRules`). 시점 규칙이 두 곳에 있으면 서로 어긋난다.

### 7.3 `feedback.system` (ISS-009)
- 성공 조건 절 다음에 목표 표현 절을 넣는다. 배열이 비었으면 절 전체를 뺀다.
```text
Target expressions of this lesson (use them for correction priority 2 and for "goodPoint"):
- {en}
```
- `principles.json`의 `feedback.rules`에 한 줄을 추가한다: `"original" must be a complete sentence or phrase the user said (at least 3 words, or the whole utterance), not a single word.`

### 7.4 실키 점검 (`eval-live.ts`)
대화 5개에 3개를 더한다: ① 10번째 턴에서 마무리 유도, ② 12번째 턴이 물음표로 끝나지 않고 `shouldEnd=true`, ③ 피드백 1회(교정의 `original`이 실제 발화, 영어 필드에 한글 없음). 수동 전용이다. 정상 실행이면 요청은 8회다(한글 재시도가 생기면 그만큼 늘어난다).

## 8. 상용화 확장 포인트 (인터페이스만)
(인증, 사용량 측정·한도, 결제 연동 지점, AI 제공자 어댑터)

`LlmProvider`, `Authenticator`, `UsageMeter`, `Entitlements`, `ContentSource`는 r2 §8 그대로다. 새 확장 지점은 만들지 않는다. 이번에 바뀌는 것은 음성 어댑터뿐이다.

```ts
// app/src/services/speech.ts
export interface TtsEngine {
  /** onDone은 정상 완료·중단·오류·타임아웃 중 무엇이든 정확히 1회. stop()을 부른 뒤에는 호출되지 않는다 */
  speak(text: string, o: { rate: number; voiceId?: string | null; onStart?(): void; onDone(): void }): void;
  stop(): void;
  listVoices(): Promise<Voice[]>;
}
export interface ListenHandle {
  stop(): void;    // 말하기 끝 → onFinal
  cancel(): void;  // 버리기 → 이후 어떤 콜백도 없음
}
export interface SttEngine {
  permission(): Promise<PermissionState>;
  requestPermission(): Promise<PermissionState>;
  capabilities(): Promise<SttCapabilities>;
  listen(h: ListenHandlers, o?: { persist?: boolean; outputDirectory?: string; contextualStrings?: string[]; endSilenceMs?: number }): ListenHandle;
}
```

### 8.1 음성 엔진 동작 규칙 (ADR-012)
**DeviceTts**
- 종료: `onDone`, `onStopped`, `onError`, 안전 타임아웃 중 먼저 온 것에서 한 번만 `onDone`을 부른다. 기존 `token` 검사는 유지한다.
- 안전 타임아웃 `[가정]`: `4000 + 단어 수 × 600 / rate` ms. 울리면 `Speech.stop()`을 부르고 종료 처리한다.
- 새 `speak()`를 부를 때 이전 재생이 남아 있으면 먼저 `Speech.stop()`을 부른다. iOS는 재생을 줄 세우므로, 그대로 두면 타임아웃이 앞 문장 시간까지 재게 된다.
- 음성 ID: 음성 목록을 한 번 읽어 기억한다. 목록에 없는 ID면 `voice`를 빼고 재생한다. 목록을 아직 못 읽었으면 그대로 넘긴다(타임아웃이 보호). 저장된 설정값은 지우지 않는다.

**DeviceStt**
- `continuous: STT_CONTINUOUS`(= true).
- 결과 합치기: `isFinal`이면 조각 목록에 추가하고 중간 결과를 비운다. 아니면 중간 결과를 바꾼다. 방금 추가한 조각과 같은 내용의 final이 또 오면 무시한다. 최종 문장은 조각과 중간 결과를 공백으로 이어 붙이고 공백을 정리한 것이다.
- `onInterim`에도 합친 문장을 준다.
- 무음 타이머: 결과가 하나도 없을 때는 `SILENCE_MS`(5000). 결과가 온 뒤에는 `endSilenceMs`(기본 5000).
- 호출하는 쪽: 역할극·복습·다시 말해 보기 = `VOICE_END_SILENCE_MS`(3000). 따라 하기 = 기본값("멈추기" 버튼이 있다).
- `cancel()`: 먼저 완료 표시와 구독 해제를 하고 `abort()`를 부른다. 화면 이탈과 문장 이동은 모두 `cancel()`을 쓴다.
- `iosCategory: { category: "playAndRecord", categoryOptions: ["defaultToSpeaker", "allowBluetooth"], mode: "default" }`.

### 8.2 `useRoleplayLoop` (`app/src/components/useRoleplayLoop.ts`)
화면에서 턴 루프를 떼어 낸다. 화면은 레이아웃과 표시만 맡는다. 영구 상태는 지금처럼 `conversationSession`에 있다.
```ts
export const ROLEPLAY_TIMING = { thinkingMs: 3000, editHoldMs: 1500 };  // 테스트에서 바꿀 수 있는 객체
export interface RoleplayLoop {
  online: boolean; thinking: boolean; emptyMsg: boolean; sayThis: string | null;
  micIssue: MicIssue | null; setMicIssue(i: MicIssue | null): void;
  canEdit: boolean;                       // 음성 발화가 아직 확정되지 않음
  editing: boolean; draft: string; setDraft(t: string): void;
  start(): Promise<void>; listen(): void; stopListening(): void;
  sendText(): void;                       // 텍스트 모드 또는 고친 문장
  edit(): void; cancelEdit(): void;       // cancelEdit: 고치던 발화를 버리고 idle (다시 말하기)
  retry(): void; end(reason: EndReason): Promise<void>;
}
```
구현 규칙:
1. **순번(`seq`)**: 요청마다 1씩 늘린다. 응답이 왔을 때 순번이 다르면 버린다. 고치기·끝내기·화면 이탈도 순번을 늘린다.
2. **확정**: 음성 발화는 응답 도착과 `editHoldMs` 경과가 모두 끝나야 확정한다. `editHoldMs`가 0이면 타이머 없이 바로 확정한다. 텍스트·고친 문장은 응답이 오면 바로 확정한다. 확정할 때 사용자 발화와 AI 응답을 순서대로 DB에 저장한다.
3. **오류**: 응답이 오류면 기다리지 않고 바로 오류 상태로 간다. 이때 사용자 발화를 저장한다. "다시 시도"는 같은 발화를 다시 저장하지 않는다. 오류 상태에서는 고치기를 보이지 않는다.
4. **고치기**: 상태 `sending → idle`(전이표에 추가), `conversationSession.revokeLastUser()`(마지막 사용자 줄 제거, `turns` −1), 편집창에 인식 문장. 보내면 `input_mode="edited"`, `stt_raw`는 처음 인식 문장.
5. **끝내기**: 전송 중에 끝내면 저장하지 않은 사용자 발화를 먼저 저장하고 `conversation.end`를 부른다. 이미 한 말은 피드백에 포함한다. 듣는 중이면 `cancel()`.
6. **속도(ISS-010)**: `speakAi`는 호출 시점의 `lessonSession.rate`를 쓴다. 이 값은 레슨을 시작할 때 `settings.ttsRate`로 정해지고, 듣기·따라 하기에서 바꾸면 이어진다.
7. **지연 계측**: `speechEnd`는 "다 말했어요"를 눌렀으면 그 시각, 자동 종료면 `onFinal`을 받은 시각. `ttsStart`는 TTS `onStart` 시각. 고친 발화와 텍스트 입력은 재지 않는다(`LatencyRecorder.cancel()` 추가). 자동 종료는 앞의 무음 대기가 빠지므로 M-07은 버튼으로 끝낸 턴으로 잰다.

## 9. 보안·비용

| 항목 | 이번 변경의 영향 |
|------|----------------|
| AI 키·앱 토큰·무로그·strict 검증 | 변경 없음. 새 필드 `targetExpressions`도 strict 스키마이고 로그에 남기지 않는다 |
| 전송 데이터 | 텍스트만 보낸다. 추가되는 것은 레슨 콘텐츠(목표 표현)뿐이고 개인 데이터가 아니다 |
| 고치기 전 문장 | 자동 전송 때문에 **고치기 전 인식 문장도 AI로 전송된다.** 첫 실행 안내의 "AI에는 인식된 텍스트만 보내요"에 해당하므로 문구는 바꾸지 않는다 |
| 녹음 | `cancel()`로 버린 녹음도 캐시 폴더에 있으면 레슨을 나갈 때 지워진다(r2 §5.2) |
| 비용 | 월 0원 유지. LLM 요청은 12턴 + 피드백 1회 + 힌트 + 고친 횟수. 힌트와 고치기가 없으면 레슨당 최대 13회 |

## 10. 추적표와 TASK

### 10.1 폴더·명령 규약
폴더는 r2 §10.1과 같다. 앱 테스트는 `app/tests/{unit,component,mocks,helpers,manual}/`, 프록시 테스트는 `proxy/tests/`에 둔다.

| 목적 | 명령 (저장소 루트 기준) |
|------|----------------------|
| **앱 테스트 (판정용)** | `cd app && npm test -- --testTimeout=30000` — 캐시 유무와 관계없이 같은 결과를 얻기 위한 표준 명령(F7) |
| 앱 타입 검사 / 콘텐츠 검증 | `cd app && npm run typecheck` / `cd app && npm run validate:content` |
| 레슨 JSON 재생성 | `cd app && npx tsx scripts/build-lessons.ts` |
| 프록시 테스트 / 타입 검사 | `cd proxy && npm test` (vitest + `@cloudflare/vitest-plugin`) / `cd proxy && npm run typecheck` |
| iOS 번들 확인 | `cd app && CI=1 npx expo export --platform ios --output-dir <임시 폴더>` |
| 실키 점검 (수동) | `cd proxy && npm run eval:live` |
| 실기기 실행 (수동) | `cd app && npx expo run:ios --device` |
| **개발 완료 기준** | 앱 테스트·타입·콘텐츠, 프록시 테스트·타입 — 5개 모두 exit 0 |

- 라우터가 필요한 테스트는 `expo-router/testing-library`의 `renderRouter`를 쓴다. 이 저장소의 jest 설정에서 동작하는 것을 확인했다.
- 시작 시점 기준선 [확인]: 앱 283/285, 프록시 62/71. 실패 11건은 모두 ISS-006·007이다.

**설계가 바뀌어 고쳐야 하는 기존 테스트.** 아래 목록만 고칠 수 있다. 그 밖의 기존 테스트가 깨지면 테스트가 아니라 구현을 고친다. tester는 5단계에서 이 변경을 다시 확인한다.

| 파일 | 고칠 내용 | 이유 |
|------|----------|------|
| `app/tests/component/tester-iter01.test.tsx` | `CONTRACT_MAX_HISTORY` 24 → 25와 관련 주석, `voiceTurn`에서 `rp-send-recognized` 탭 제거 | ADR-010·011 |
| `app/tests/component/roleplay.test.tsx` | `voiceTurn` 같은 변경, "고친 문장이 전송됨"은 전송 중에 고치는 흐름으로 | ADR-011 |
| `app/tests/component/feedback.test.tsx` | "실패 → 다시 시도"의 오류 코드를 `QUOTA_EXCEEDED`에서 `UPSTREAM_ERROR`로 | §6 retryable 규칙 |
| `app/tests/unit/data.test.ts` | 스키마 버전 기대값(1 → 2)이 있으면 수정 | §5.2 |
| `app/tests/helpers/services.tsx`, `app/tests/mocks/*` | `FakeStt.cancel`, `FakeTts.onStart`, 기본 `editHoldMs = 0` | §8.1 |
| `app/tests/unit/content-source-match.test.ts` | 패치를 덮은 원문과 비교, `ko`·`closingPrompt` 대조 추가 | §5.5 |
| `proxy/tests/router.test.ts` | history 초과 기준 25줄 → 26줄 | ADR-010 |
| `proxy/tests/prompts.test.ts`와 스냅숏 | 마지막 턴에 `closingPrompt`가 **없음**, 10·11턴에 있음, 스냅숏 갱신 | §7.2 |

### 10.2 추적표: ISS → 설계 요소 → TASK
| ISS / 동기화 | 설계 요소 | TASK |
|-------------|----------|------|
| **ISS-006** | ADR-010, §6 상한, S09 retryable | 048, 057, 067 |
| **ISS-011** | §4.1 | 056, 068 |
| ISS-003 | ADR-013, §5.3, §5.4, §5.5 D | 058, 059, 060 |
| ISS-007 | §5.3 `ko` 필수, §5.5 A | 060 |
| ISS-008 | ADR-010, §7.2 | 049, 051 |
| ISS-009 | §6 `targetExpressions`, §7.3 | 048, 050, 057 |
| ISS-010 | §8.2-6 | 054 |
| ISS-012 | ADR-014, §4.4 | 062 |
| ISS-013 | S09·S10, §8.1 | 057, 058 |
| ISS-014 | ADR-012, §8.1 | 052, 053, 068 |
| ISS-015 | ADR-014, §4.2 | 061 |
| ISS-016 | ADR-011·012, §8.2 | 053, 054, 055, 068 |
| ISS-002 | S11·S12 진입 경로 | 061 |
| ISS-004 | §5.5 B | 060 |
| ISS-005 | ADR-015, §5.2 | 064 |
| ISS-017 | §5.5 C, 검증 규칙 4 | 060 |
| ISS-018 | §6 피드백 후처리 | 050 |
| ISS-019 | §4.3 | 057, 065, 066 |
| ISS-020 | §4.5 | 063 |
| ISS-021 | S07 이동, S16 1회 기록, `cancel()` | 053, 066 |
| ISS-024 | ADR-016 | 052 |
| 동기화 2~5항 | §1.1, §10.1 | 문서 반영으로 끝 (코드 변경 없음) |
| 동기화 6항 | §7.1 | 049 |
| 동기화 7항 | §5.2 | 065 |

**REQ·NFR 회귀 범위** (새 REQ 없음 — r2 §10.2 매핑 유지)
| REQ / NFR | 이번에 영향을 주는 TASK |
|-----------|----------------------|
| REQ-001 | 없음 (회귀만) |
| REQ-002, 016 | 064, 057, 065, 066 |
| REQ-003, 004, 015 | 061, 062, 065, 066 |
| REQ-005, 007 | 052, 060 |
| REQ-006 | 053, 058, 059, 066 |
| REQ-008, 009, 018 | 048, 049, 053, 054, 055, 056, 058 |
| REQ-010 | 049, 051 |
| REQ-011 | 060 |
| REQ-012, 013, 014 | 050, 057, 058, 066, 067 |
| REQ-017 | 052 (고지 문구), 065 (삭제 대상 테이블은 그대로) |
| REQ-019 | 048, 055, 057 |
| NFR-01 / NFR-02 / NFR-03 | 068 / 056, 063, 068 / 052, 055, 068 |
| NFR-04, 05, 09 | 없음 (회귀만: r2 §9 점검 반복) |
| NFR-06 / NFR-07 / NFR-08 | 059, 060 / 062 / 없음 (회귀만) |

### 10.3 TASK 목록 (iter-01에 이어 048부터)
모든 TASK의 공통 완료 기준: 해당 폴더의 타입 검사 통과, §10.1 목록 밖의 기존 테스트가 깨지지 않음. TASK 하나는 반나절 이하다.

| TASK ID | 내용 | 관련 REQ/ISS | 의존 | 완료 기준 |
|---------|------|-------------|------|----------|
| TASK-048 | 프록시 계약: `MAX_TURNS`·`MAX_HISTORY`(식)·`MAX_REPLY`, `/v1/feedback`의 `targetExpressions?` | ISS-006, 009, REQ-008, 019 | — | TC-P-04 9건 통과. history 25줄 200 / 26줄 400(turn·hint·feedback). 1001자 응답 → 502. `targetExpressions` 있음·없음 모두 200, 그 안의 알 수 없는 필드는 400 |
| TASK-049 | 턴 단계 `phase.ts`, `turn.system` ⑦절, `stripTrailingQuestion`, `principles.json` 버전, `SCENE_START` 주석을 §7.1 기준으로 | ISS-008, 동기화 6, REQ-010 | 048 | 경계 테스트 maxTurns 12의 1·9·10·11·12턴 단계. 10·11턴 프롬프트에 `closingPrompt`와 "turn 10 of 12"가 있고 12턴에는 `closingPrompt`가 없음. "Take care. Anything else?" → "Take care.", 질문 한 문장뿐이면 그대로. 스냅숏 3종(open/closing/final) |
| TASK-050 | 피드백: 목표 표현 절, `rules` 추가, 인용 검사(단어 단위·최소 길이), 영어 필드 한글 검사 | ISS-009, 018, REQ-012 | 048 | 프롬프트에 목표 표현 5개 포함, 빈 배열이면 절 없음. §6의 통과·거부 예시 5개 테스트. 한글이 섞인 교정 제거, 대안 `en`에 한글이면 502 |
| TASK-051 | `eval-live.ts`에 3개 추가 (§7.4) | ISS-008, 009 | 049, 050 | `npm run typecheck` 통과, 키가 없으면 exit 2. 실키 결과는 환경 준비 뒤 TASK-068에서 기록 |
| TASK-052 | `DeviceTts`: 종료 1회 보장, 안전 타임아웃, 이전 재생 정리, 음성 ID 확인, `onStart`. ISS-024 정리 3건 (ADR-016) | ISS-014, 024, REQ-005, 017 | — | 목 테스트: onStopped·onError·타임아웃에서 각각 `onDone` 1회, `stop()` 뒤 0회, 두 경로가 겹쳐도 1회. 없는 음성 ID면 `voice` 미전달. `grep -n "Google" app/src/i18n/ko.ts` 0건, `package.json`에 `android` 스크립트 없음 |
| TASK-053 | `DeviceStt`: 연속 인식, 조각 합치기, 무음 규칙, `cancel()`, `iosCategory`. 기존 화면의 이탈 정리를 `cancel()`로 교체 | ISS-014, 016, 021, REQ-018 | — | 목 테스트: final 2개+중간 1개 → 한 문장, 같은 final 반복 무시. 결과 전 5초 / 결과 뒤 `endSilenceMs`에 종료. `cancel()` 뒤 onFinal·onError 0회. 시작 옵션에 `continuous`·`iosCategory` |
| TASK-054 | `useRoleplayLoop` 분리(동작은 그대로), 역할극 TTS 속도 | ISS-010, 016, REQ-002, 008 | 052, 053 | 기존 roleplay 테스트가 **수정 없이** 통과. 새 테스트: `lessonSession.rate`가 0.75면 시작 대사와 응답 모두 rate 0.75 |
| TASK-055 | 자동 전송·고치기 창·"다 말했어요"·지연 계측 (§8.2 1~5, 7), `revokeLastUser`, 전이 `sending → idle` | ISS-016, REQ-008, 009, 019, NFR-03 | 054 | 테스트: 인식 후 탭 없이 요청 1회. 응답이 먼저 와도 1.5초 전에는 TTS 시작 안 함. 고치기 → 첫 응답 무시, `turnIndex` 그대로, DB에는 고친 문장만(`edited`, `stt_raw` 보존). 취소 → 줄·턴 수 복구. 전송 중 끝내기 → 사용자 발화 저장. 오류 → 재시도 시 발화 중복 없음 |
| TASK-056 | S08 레이아웃: `KeyboardSafe`, 3단 구조, 자동 스크롤, 목표 자동 접기, 태블릿 하단 고정 | **ISS-011**, REQ-009, 018, NFR-02 | 055 | 컴포넌트 테스트(폰·태블릿): `rp-controls`가 `rp-transcript` 바깥에 있음, 줄 추가 시 `scrollToEnd` 호출, 모든 ScrollView에 `keyboardShouldPersistTaps="handled"`, 입력창 포커스 시 목표 접힘(폰). 실기기 확인은 TASK-068 |
| TASK-057 | S09: `targetExpressions` 전송, retryable 규칙, `KoreanNote`, "다시 말해 보기" 마이크 확인·빈 인식·오류 처리·이탈 시 `cancel()`, 듣는 동안 다른 카드 버튼 비활성 | ISS-006, 009, 013, 019, REQ-012, 016, 019 | 048, 053, 059 | 테스트: 요청에 목표 표현 5개. INVALID_REQUEST·QUOTA_EXCEEDED는 `fb-reload` 없음, UPSTREAM_ERROR는 있음. koreanHelp 끔 + BEG에서 잘한 점 설명 숨김·버튼으로 표시. 빈 인식·권한 거부·오류 때 0% 표시와 점수 저장 없음 |
| TASK-058 | S10: 빈 인식·오류 처리, `compareHintsFor` 적용, 이탈 시 `cancel()` | ISS-013, 003, REQ-014, 018 | 053, 059 | 테스트: 빈 인식 → "다시 말해 주세요", `next_review_date`·`interval_step` 그대로. NETWORK → S15 오프라인 모달, UNKNOWN → 안내 문구. "512" 카드에 "five twelve" → 100. 말하는 도중 화면을 나가도 카드 변화 없음 |
| TASK-059 | 비교 엔진: `wildcards`, `CompareHints`, `compareHintsFor`, 스키마와 검증 규칙 2·3 | ISS-003, REQ-006, NFR-06 | — | §5.4 기대값 5행 테스트. 검증 실패 픽스처 2종. TC-006-01~09와 기존 compare 테스트 통과, 50단어 문장 50ms 미만 |
| TASK-060 | 콘텐츠 반영: `lesson-md.ts`의 패치 읽기(§5.5), `build-lessons.ts`(임시 closingPrompt 3건 삭제, `trailingRules`에서 마무리 문장 제거), JSON 재생성, `ko` 필수화, 검증 규칙 1·4·5. **전제: `loop/iter-02/21-lessons-patch.md`가 있음.** 없으면 이 TASK만 멈추고 dev-report에 적는다 | ISS-003, 004, 007, 017, REQ-005, 011 | 059, planner 패치 | `validate:content` 통과. TC-011-04 통과. 레슨 9개 × 목표 표현 5개에 `ko`. 원문 대조 테스트가 패치까지 비교. 패치의 표 행 수가 모자라거나 영어 문구가 다르면 스크립트가 오류로 끝남 |
| TASK-061 | `useFocusKey`와 라우트 4곳, `createNav`(`dismissTo`), S12의 복습 카드 버튼 | ISS-015, 002, REQ-003, 013~015 | — | `renderRouter` 테스트: 홈 → 복습 완료 → 뒤로 → "오늘 복습" 버튼 사라짐. 레슨을 마치고 홈으로 → 완료 표시, 홈이 1겹(`canGoBack()` false). 첫 진입 때 로드 1회. S12 버튼 → `/review/cards`, 카드 삭제 후 돌아오면 장수 갱신 |
| TASK-062 | 헤더 제목·뒤로 버튼 (§4.4) | ISS-012, NFR-07 | 061 | 테스트: 모든 라우트에 한국어 제목이 있고 라우트 이름 그대로인 제목이 0건. S05~S08에 `lesson-back`이 있고 눌러서 이전 단계로 이동. S09·S16에는 없음 |
| TASK-063 | `ListItem`·`ListRow`, 중첩 ScrollView 제거 (§4.5) | ISS-020, NFR-02 | 057, 058, 061, 065, 066 | 테스트: 목록 항목 `minHeight ≥ 44`(S07·S09·S11·S12·S14). S10 태블릿 목록에 버튼 역할 없음. 폰 S13·S14에 ScrollView 1개 |
| TASK-064 | 설정 저장 규칙 (ADR-015) | ISS-005, REQ-002, 016 | — | 테스트: §5.2의 예 2개, 기본값과 같은 값을 고르면 행 삭제, 재오픈 후 유지. TC-002-01·TC-016-01·02 통과 |
| TASK-065 | 마이그레이션 002, `migrate()` 트랜잭션, `meaningKo` 저장·조회, S13에 뜻과 `KoreanNote` | 동기화 7, ISS-019, REQ-015 | 057 | 테스트: 데이터가 든 v1 DB → v2에서 데이터 유지·버전 2, 2회 실행 무해. 마이그레이션 SQL이 실패하면 버전이 그대로. S13에 뜻 표시, 없으면 줄 자체가 없음 |
| TASK-066 | S07: 녹음 중 이동 시 `cancel()`, 뜻 항상 표시, `CompareHints` 적용. S16: `lessonSession`에 1회 실행 표시와 요약 저장 | ISS-021, 019, REQ-006, 015 | 053, 059 | 테스트: 녹음 중 다음 문장 → 이전 결과가 새 카드에 안 나오고 저장도 안 됨. koreanHelp 끔에서도 문장 뜻 표시. S16을 두 번 열어도 학습 시간·카드 1회, 두 번째에도 요약 표시 |
| TASK-067 | 12턴 통합 테스트: 역할극 12턴 → 피드백 → 마무리 → 복습 카드 (앱, 목 API) | ISS-006, 008, REQ-008, 012~014 | 055, 057, 058, 066 | 테스트 1개로 전 경로 통과: 턴 요청 12회(`turnIndex` 1~12), 피드백 이력 25줄, 레슨 완료, 카드 생성, 다음 날 복습 목록에 나옴. TC-008-05·06 통과 |
| TASK-068 | `device-checklist.md` 보강(아래 §10.4)과, 환경이 준비되면 실기기·실키 점검 수행 | NFR-01~03, ISS-011·012·014·015·016·020 | 051, 056, 060, 062, 063 | 문서 보강은 환경 없이 완료. 점검 결과는 dev-report에 기록하고, 환경이 없으면 "환경 대기"로 적는다 |

**TASK 수: 21개** (048~068). 권장 순서:
1. 서로 독립: 048, 052, 053, 059, 064
2. 프록시: 049, 050 → 051
3. 역할극: 054 → 055 → 056 (S2)
4. 화면: 057, 058, 066, 061 → 062, 065 → 063
5. 콘텐츠: 060 (planner 패치가 오면 바로)
6. 마감: 067 → 068

### 10.4 이월 TASK와 실기기 점검 보강
**이월 (환경 대기, 새 TASK 번호 없음)**: TASK-003·020·021·022·024·029·037·046·047의 실기기·실키 수동 기록. 코드 작업은 남아 있지 않다. 완료 기준은 r2 §10.3 그대로다.

TASK-068에서 체크리스트에 더할 항목:
| 점검 | 기대 | 관련 |
|------|------|------|
| 폰, 텍스트 모드로 8턴 이상 | 매 턴 입력창·보내기가 키보드 위에 보이고, 한 번 탭으로 전송됨 | ISS-011 |
| 폰 가로 + 키보드, iPad Split View + 키보드 | 입력창이 가려지지 않음 | ISS-011 |
| 문장 중간에 1~2초 쉬며 말하기 (iOS 버전 기록) | 문장이 잘리지 않고 이어짐, 단어 중복 없음 | ADR-012 |
| "다 말했어요"로 끝낸 10턴의 `[dev] median/p90` | 중간값 ≤3초, p90 ≤5초 | ISS-016, M-07 |
| 말하기 직후 AI 음성의 크기·출력 경로 | 스피커로, 듣기 단계와 비슷한 크기 | ISS-014 |
| AI가 말하는 중 전화 수신·Siri 실행 | 돌아온 뒤 마이크를 쓸 수 있음 | ISS-014 |
| 레슨 단계 헤더·뒤로 버튼, 마무리 → 홈 | 한국어 제목, 홈에서 뒤로 가기 없음 | ISS-012·015 |

## 11. 열린 질문 / [가정]

**사람 확인이 필요한 항목** (모두 개발을 막지 않는다)
| # | 항목 | 기본값 |
|---|------|--------|
| Q1 | D4: iPhone·iPad의 iOS 버전 | r2 ADR-002 유지(설치 16.4, 기능 보장 17). iOS 18 이상이면 ADR-012의 연속 인식 확인이 특히 중요하다 |
| Q2 | 환경 준비 일정 (Xcode·Cloudflare·Gemini 키) | 준비 전에는 TASK-068의 점검 부분과 이월 TASK를 "환경 대기"로 둔다 |
| Q3 | ISS-022·023 보류 동의 | 70-iteration-summary 제안대로 보류 유지 |

**orchestrator가 정할 항목**
- **ISS-025 (신규, S3)**: 캐시가 없는 환경에서 앱 테스트가 시간 초과로 실패한다(F7). 이번에는 판정용 명령에 `--testTimeout=30000`을 붙여 피한다. jest 설정에 값을 넣는 수정은 승인된 범위 밖이라 TASK를 만들지 않았다. iter-02에 넣을지 결정이 필요하다.

**[가정] 목록**
1. 고치기 창 1.5초(`editHoldMs`).
2. 말한 뒤 무음 3초(`VOICE_END_SILENCE_MS`). 실기기에서 문장이 잘리거나 답답하면 이 상수만 바꾼다.
3. iOS 연속 인식의 결과 조각은 §8.1 방식으로 이으면 된다(모듈 소스로 추정, 실기기 미확인). 문제가 있으면 `STT_CONTINUOUS=false`로 되돌린다.
4. 오디오 mode `default`가 TTS 음량에 유리하고 인식률을 떨어뜨리지 않는다. 인식이 나빠지면 `measurement`로 되돌린다.
5. TTS 안전 타임아웃 식(`4000 + 단어 수 × 600 / rate`).
6. 와일드카드는 단어 1~3개.
7. `closing` 단계는 마지막 2턴 전부터(12턴이면 10턴). 21-lessons의 "10턴이 되도록"과 같다.
8. 역할극 도중 뒤로 가면 확인 없이 나가고 기록에 남기지 않는다.
9. 피드백을 받지 못한 레슨은 완료로 세지 않는다(r2 [가정] 5 유지). 한도 초과로 실패해도 같다.
10. `KeyboardSafe`의 위치 측정 방식은 실기기에서 확인한다(TASK-068).

**ACCEPTANCE 자체 점검**
- [x] scope의 모든 REQ/ISS가 추적표에 매핑 — ISS 21건과 동기화 2~7항이 §10.2에 있음. REQ-001~019·NFR-01~09는 회귀 범위 표에 있음
- [x] ADR ≥ 6개 — r2의 9개 유지, 신규 7개(ADR-010~016)
- [x] 구성도(§3)·화면 목록(§4)·데이터 모델(§5)·API 계약(§6) 존재
- [x] TASK 21개마다 완료 기준, 테스트 실행 명령(§10.1) 명시
- [x] frontmatter 완성, status: ready
