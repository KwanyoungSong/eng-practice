---
doc_id: iter-04/30-design
stage: design
iteration: 04
author_agent: architect
inputs: [iter-01/20-prd (r2), iter-01/30-design (r2), iter-02/30-design, iter-03/30-design, iter-03/40-dev-report, iter-03/50-test-report, iter-03/60-review, iter-03/70-iteration-summary, loop/STATUS, loop/BACKLOG]
status: ready            # draft | ready | approved | rejected | blocked
next_agent: developer
issues_closed: []
issues_opened: [ISS-052, ISS-053]
updated: 2026-12-25
---

# 30. 기술 설계 (iter-04 개정)

> **읽는 법**: iter-03/30-design.md(이하 "i3")에서 **바뀐 부분만** 적는다. 우선순위는 이 문서 → i3 → iter-02(이하 "i2") → iter-01 r2(이하 "r2")다.
> **표기**: `[가정]` = 확인하지 못하고 정한 값(§11에 모음). `[확인]` = 2026-12-25에 코드, 화면 사진, 설치된 모듈에서 확인한 사실.

## 1. 이번 반복 범위 (REQ / ISS)

| 구분 | 항목 |
|------|------|
| 새 REQ | 없음. REQ-001~019, NFR-01~09는 유지하고 회귀 검증한다 |
| P0 | ISS-011 (S2) + ISS-051 (S3) |
| P1 (S3) | ISS-042, 043, 014, 033 |
| P2 (S4) | ISS-040, 041, 044, 045, 046, 039, 047, 050 |
| 설계 동기화 | iter-03/40-dev-report §8.4 (헤더 불투명) → §4.6 |
| 실기기 확인만 | ISS-014 (M-27·28), ISS-033 (M-13). 코드 TASK 없음 |
| 범위 밖 | ISS-022·023(보류), 신규 ISS-052·053, REQ-020~027, -02 레슨, Android |

### 1.1 이번에 확인한 사실 (설계 근거)
| # | 사실 [확인] | 영향 |
|---|------------|------|
| H1 | iPhone 17 가로 + 키보드에서 헤더 아래 끝(78pt)과 키보드 위 끝(약 195pt) 사이는 **약 117pt**뿐이다. 지금은 목표 줄이 64pt를 쓰고, 컨트롤 칸은 50% 상한 때문에 58pt이며, 그중 21pt가 홈 표시줄 여백이다 | **i3 §8.4 대응안만으로는 부족하다.** 목표 줄 64 + 한 줄 입력 73 + 여백 21 = 158pt가 필요하다. 목표 줄과 여백도 없애야 한다 (ADR-025) |
| H2 | 키보드가 올라와도 `SafeAreaView`의 아래 여백 21pt가 남는다 | 키보드가 보이는 동안 아래 여백은 0으로 한다 |
| H3 | S08을 뺀 모든 화면이 `Screen` 하나를 거친다. 좌우·아래 안전 영역을 쓰는 곳은 S08의 아래쪽뿐이다 | `Screen` 한 곳을 고치면 ISS-051이 거의 해결된다 |
| H4 | `useSafeAreaInsets()`는 Provider 밖에서 예외를 던진다. 테스트의 `renderWith`에는 Provider가 없다 | `SafeAreaInsetsContext`를 직접 읽고 없으면 0으로 본다. 기존 테스트를 고치지 않아도 된다 |
| H5 | `expo-network`에 연결 변화를 알려 주는 `addNetworkStateListener`가 있고 jest 목도 이미 있다 | 새 의존성 없이 구독할 수 있다 |
| H6 | 마이크 안내 창을 닫으면 `issue`가 null이 되어 `micOk`가 true가 된다 | "문제 없음"과 "모름"이 섞여 있다. 상태를 나눈다 (ADR-027) |
| H7 | 후처리는 **끝에 있는** 질문만 지우고, 질문만 있는 12번째 응답은 그대로 내보낸다. 이 동작을 기대하는 기존 테스트가 있다 | ISS-041은 경우 추가로 끝나지 않는다. 규칙과 해당 테스트를 함께 바꾼다 (ADR-028, §10.1) |
| H8 | 설치된 모듈 중 Expo SDK 58 지정 버전과 다른 것은 `react-native-gesture-handler`(3.5.2, 지정 `~3.3.0`) 하나뿐이다. 3.3.0은 npm에 있다 | ISS-050만 고치면 되고, 목록 전체를 검사하는 테스트로 재발을 막는다 |
| H9 | `tsx`가 요구하는 `esbuild`는 `~0.28.0`, 설치된 것은 0.28.2다 | 같은 범위로 선언하면 하나만 설치된다 |

## 2. ADR (설계 결정 기록)

ADR-001~024는 유효하다. 달라진 관계만 적는다.

| 기존 ADR | 이번 상태 |
|--------|----------|
| ADR-009 반응형, i2 §4.1 S08 폰 배치 | ADR-025·026으로 보완 |
| ADR-018 다시 말해 보기는 뜻만 | ADR-027(표시·버튼), ADR-029(뜻의 조건)로 보완 |
| ADR-022 종료 응답에 질문 없음 | 원칙은 유지. 후처리 규칙은 **ADR-028로 대체** |
| ADR-023 기기 내 인식 전환 | 변경 없음 (조건부, M-13 대기) |
| 나머지 (프레임워크, 저장, LLM, 음성, 프록시, 콘텐츠 등) | 변경 없음 |

### ADR-025 폰 가로 + 키보드에서는 입력에 필요한 것만 남긴다 (ISS-011)
- 맥락: 쓸 수 있는 높이가 117pt다(H1). iPhone 15·17e처럼 짧은 변이 390pt대인 폰은 약 105pt로 본다 `[가정]`.
- 선택지: (a) i3 §8.4대로 보조 버튼만 숨기고 한 줄 배치 (b) **(a)에 더해 목표 줄과 아래 여백도 없앰** (c) 역할극을 세로로 고정.
- 결정: **(b)**. 이 상태를 "압축 배치"라고 부른다. 입력 줄은 61pt(버튼 48 + 여백 12 + 구분선 1)이고 나머지는 자막이 쓴다.
- 결과·트레이드오프: (a)는 158pt가 필요해 또 잘린다. (c)는 NFR-02(가로 지원)에 어긋난다. 힌트·끝내기는 키보드를 닫아야 쓸 수 있으므로 "키보드 닫기" 버튼을 둔다.

### ADR-026 안전 영역은 공용 부품이 책임진다 (ISS-051)
- 맥락: 가로에서 Dynamic Island가 본문을 가리고, 긴 화면의 마지막 버튼이 홈 표시줄과 겹친다.
- 선택지: (a) Stack `contentStyle`에 여백 (b) **`Screen`과 S08이 좌우·아래 안전 영역만큼 안쪽 여백을 둠** (c) 화면마다 `SafeAreaView`.
- 결정: **(b)**. 좌우는 `max(기본 여백, 안전 영역)`, 아래는 `기본 여백 + 안전 영역`이다. 위쪽은 불투명 헤더가 맡는다(§4.6).
- 결과·트레이드오프: (a)는 스크롤 내용이 화면 끝까지 이어지지 않고 끊겨 보인다. (c)는 빠뜨리기 쉽다. 새 화면도 `Screen`을 쓰면 자동으로 지켜진다.

### ADR-027 마이크 상태를 "확인 중 / 사용 가능 / 다시 확인 필요"로 나눈다 (ISS-040·043)
- 맥락: 확인이 끝나지 않았거나 실패했을 때 버튼이 말없이 반응하지 않는다. S09는 확인 중과 듣는 중이 똑같이 보인다.
- 선택지: (a) 실패를 권한 거부로 취급 (b) 실패하면 확인 없이 듣기 시작 (c) **상태를 나누고, 모르면 누를 때 다시 확인**.
- 결정: **(c)**. 다시 확인해도 실패하면 새 안내 `CHECK_FAILED`를 띄운다. S09에는 "듣는 중"과 "다 말했어요"·"그만두기"를 둔다.
- 결과·트레이드오프: (a)는 권한이 켜진 사용자에게 틀린 안내가 된다. (b)는 원인 안내가 늦고, S09의 기존 재현 테스트(듣기를 시작하지 않아야 함)와 맞지 않는다. S08 시작은 i3 ADR-021대로 확인 실패를 무시하고 진행한다.

### ADR-028 끝내는 응답에는 물음표가 하나도 없다 (ISS-041, ADR-022 후처리 대체)
- 맥락: 같은 종류의 문제가 세 번 나왔다(ISS-008 → 034 → 041). 매번 질문이 **어디에, 어떤 약어 뒤에** 오는지를 하나씩 막았기 때문이다.
- 선택지: (a) a.m./p.m.과 "질문 뒤 인사"를 추가로 처리 (b) 모델에 다시 요청 (c) **결과의 성질을 규칙으로 정하고, 못 지키면 정해진 문장으로 바꿈** (d) 마지막 응답을 항상 고정 문장으로.
- 결정: **(c)**. 불변 조건은 하나다: **`shouldEnd=true`로 나가는 `reply`에는 `?`가 없다.** 위치와 문장 나누기의 정확도와 상관없이 지켜진다(§6).
- 결과·트레이드오프: 문장을 잘못 나누면 필요한 문장까지 지울 수 있다. 하지만 질문이 남는 쪽으로는 틀리지 않는다. (b)는 무료 한도를 더 쓰고 앱의 10초 제한을 넘길 수 있다. (d)는 장면에 맞는 인사를 잃는다. 물음표 없는 권유("Let me know if…")는 질문으로 보지 않는다. 프롬프트가 막고 후처리는 하지 않는다.

### ADR-029 한국어 뜻은 "쓸 수 있는 뜻"일 때만 문제로 낸다 (ISS-044)
- 맥락: 뜻이 비면 설명이, 뜻에 영어가 섞이면 정답이 복습 카드 앞면에 나온다.
- 선택지: (a) 프록시가 거름 (b) **앱의 함수 하나가 판정하고 카드와 S09가 함께 씀** (c) 뜻이 없는 교정은 카드를 만들지 않음.
- 결정: **(b)** 와 프롬프트 한 줄 보강. 쓸 수 없으면 설명이 아니라 "내 문장을 고쳐서 다시 말해 보세요 — “원문”"을 낸다.
- 결과·트레이드오프: 앱은 어차피 빈 뜻을 처리해야 하므로 판정을 한 곳에 둔다. (c)는 REQ-013(교정마다 카드 생성)에 어긋난다. 고유명사가 든 짧은 문장은 정답 노출로 잘못 볼 수 있으나, 원문이 대신 나올 뿐이다.

### ADR-030 연결 상태는 구독한다 (ISS-042)
- 맥락: S08은 들어올 때 한 번만 연결을 확인한다.
- 선택지: (a) **구독 + 앱이 앞으로 돌아올 때 재확인** (b) 버튼을 항상 켜 두고 누를 때 확인 (c) 주기적으로 확인.
- 결정: **(a)**. 오프라인일 때 시작 버튼이 비활성인 것은 그대로다(REQ-019).
- 결과·트레이드오프: (b)는 "인터넷 연결 필요"라고 쓰인 버튼이 눌리는 모순이 있다. 앱 복귀 때의 재확인은 연결 변화 알림이 빠졌을 때를 위한 보험이다.

## 3. 시스템 구성도

구성과 데이터 흐름은 i3 §3과 같다. 굵은 글씨가 바뀌는 부분이다.

```mermaid
flowchart LR
  subgraph Device[기기: iPhone / iPad]
    Safe[<b>Screen·S08 안전 영역</b>] --- UI[화면]
    UI --> Mic[<b>useMicCheck 3상태</b>] --> Speech[SpeechService]
    UI --> Loop[useRoleplayLoop] --> Net[<b>useOnline 구독</b>]
    UI --> Mean[<b>usableMeaning</b>]
    Loop --> Api[TutorApiClient]
    UI --> Repo[Repositories] --> DB[(expo-sqlite v2)]
    UI --> Content[[번들 JSON]]
  end
  Api -- HTTPS JSON 텍스트만 --> Proxy
  subgraph CF[Cloudflare Workers Free]
    Proxy[검증] --> Prompt[PromptBuilder] --> Adapter[LlmProvider] --> Post[<b>closeReply: 물음표 없음</b>]
  end
  Adapter --> GAPI[Gemini API 무료 등급]
```

**마이크 확인 흐름 (S07·S10)**
```mermaid
stateDiagram-v2
  [*] --> checking: 화면 진입
  checking --> ok: 문제 없음
  checking --> recheck: 문제 있음(안내 창) / 확인 실패(진입 때는 안내 없음)
  ok --> ok: 말하기 → 바로 듣기
  ok --> recheck: 듣기 중 권한·지원·연결 오류(안내 창)
  recheck --> checking: 말하기 → 다시 확인
```
다시 확인해서 `ok`가 되면 사용자가 또 누르지 않아도 바로 듣기를 시작한다. 또 실패하면 `CHECK_FAILED` 안내를 띄운다.

## 4. 화면 목록과 네비게이션

라우트의 추가·삭제는 없다. **바뀌는 화면만** 적었다.

| 화면 ID | 이름 | 관련 REQ | 폰 레이아웃 | 태블릿 레이아웃 |
|---------|------|---------|-----------|---------------|
| 전체 | — | NFR-02 | 좌우·아래 안전 영역 (§4.1) | 같은 코드. iPad는 좌우 값이 0이라 아래만 달라진다 |
| S07 | 따라 하기 | REQ-006, 018 | "마이크 확인 중…" 표시, 확인 실패 안내 (§4.4) | 같음 |
| S08 | AI 역할극 | REQ-008, 009, 019 | 압축 배치 (§4.2), 연결 회복 (§4.3) | 압축 배치 없음. 연결 회복은 같음 |
| S09 | 피드백 | REQ-012, 018 | 듣는 중 표시와 버튼 2개 (§4.5) | 같음 (오른쪽 카드 안) |
| S10 | 복습 | REQ-014, 018 | S07과 같은 마이크 규칙 (§4.4) | 같음 |
| S16 | 마무리 | REQ-003, 015 | 이미 완료한 레슨이면 미완료 안내 숨김 (§4.7) | 같음 |

### 4.1 안전 영역 (ISS-051)
`ui.tsx`에 `useInsets()`를 만든다: `useContext(SafeAreaInsetsContext)`를 읽고 null이면 네 값 모두 0.

| 자리 | 왼쪽 / 오른쪽 | 아래 |
|------|--------------|------|
| `Screen`의 안쪽 여백 | `max(16, left)` / `max(16, right)` | `16 + bottom` |
| S08 목표 줄, 자막 `contentContainerStyle`, 태블릿 오른쪽 칸 | `max(16, left)` / `max(16, right)` | 지금 그대로 |
| S08 하단 컨트롤 (`rp-controls`) | `max(12, left)` / `max(12, right)` | 키보드가 보이면 0, 아니면 `bottom` |

- 여백은 ScrollView **바깥이 아니라 내용 안쪽**에 둔다. 배경과 구분선은 화면 끝까지 이어진다.
- S08의 `SafeAreaView`는 `View`로 바꾸고 위 값으로 여백을 준다. testID는 유지한다.
- 2칸 화면도 칸마다 같은 규칙을 쓴다. iPad의 좌우 안전 영역은 0이다 `[가정]`.

### 4.2 S08 폰 압축 배치 (ISS-011)
**조건**: `layout === "phone"` 이고 키보드가 보이고 창 높이가 `COMPACT_MAX_HEIGHT = 480` 미만. 세로 폰(667pt 이상)은 해당하지 않으므로 지금 배치 그대로다.

```
헤더 (그대로)
자막 ScrollView (flex 1)            ← 남는 높이 전부
[오류 문구: 1000자 초과일 때만]
[ 입력창 (flex 1) ][보내기][취소*][키보드 닫기]    *고치는 중일 때만
```

| 요소 | 압축 배치 |
|------|----------|
| 목표 줄(`rp-goal-toggle`, `rp-turn`), 고치기, 음성/키보드 전환, 힌트, 자막, 끝내기, 개발용 지연 표시 | 그리지 않음 |
| 컨트롤 칸 | 최대 높이 50% → **100%**, `flexShrink: 1`. 위아래 여백 6, 안쪽 간격 4. 넘칠 때를 위해 안쪽 ScrollView는 유지 |
| 입력창 | 보통 48pt. 고치는 중에는 여러 줄, 최대 높이 **64pt** (평소 120) |
| `rp-kb-hide` "키보드 닫기" (보조 버튼, 신규) | `Keyboard.dismiss()`. 평소 배치로 돌아가 힌트·끝내기를 쓸 수 있다 |

- **높이 확인**: 보통 48+12+1 = 61pt. 가장 큰 경우(고치는 중 + 길이 초과)는 64+4+20+12+1 = **101pt**로 105pt 안에 들어온다.
- **길이 초과 안내**(`rp-too-long`)는 모든 배치에서 입력창 **위**로 옮긴다. 그래야 입력창과 버튼을 한 줄로 만들 수 있다. 문구는 그대로다.
- **입력창을 다시 만들지 않는다.** 배치가 바뀔 때 `TextInput`이 언마운트되면 포커스를 잃고 키보드가 닫혀 배치가 되풀이해 바뀐다. 같은 부모, 같은 순서를 유지하고 스타일만 바꾼다. 숨기는 형제는 `{!compact && …}`로 자리를 남긴다. 자막 ScrollView도 마찬가지다.
- **대화 오류**(`conv.status === "error"`)가 압축 배치에서 나면 `Keyboard.dismiss()`를 부른다. "다시 시도"가 보이게 하기 위해서다.
- 압축 배치로 들어가고 나올 때 자막을 맨 아래로 스크롤한다.
- 키보드 표시 여부는 `components/useKeyboardVisible.ts`에 둔다. 처음 값은 `Keyboard.isVisible()`, 이후 `keyboardWillShow`/`keyboardWillHide`를 듣는다.

### 4.3 S08 연결 회복 (ISS-042)
- `online`이 바뀌면 시작 버튼과 `rp-offline`이 바로 바뀐다. 오프라인 → 온라인이면 "시작"이 켜지고, 시작 전에 끊기면 다시 꺼진다.
- 대화가 시작된 뒤에는 이 값을 쓰지 않는다. 오류 처리는 지금과 같다(REQ-019).

### 4.4 마이크 확인 (S07·S10, ISS-040)
| 상태 | 말하기 버튼 | 누르면 |
|------|-----------|--------|
| `checking` | 비활성, 문구 "마이크 확인 중…" | — |
| `ok` | 지금 문구 | 바로 듣기 (같은 틱에서 시작) |
| `recheck` | 지금 문구 | 다시 확인 → 문제 없으면 듣기, 있으면 안내 창 |

- 확인하는 동안 문장·카드·화면을 옮기면 듣기를 시작하지 않는다.
- `CHECK_FAILED` 안내 창(testID `mic-modal-CHECK_FAILED`): 제목 "마이크를 확인하지 못했어요", 본문 "잠시 후 다시 시도해 주세요. 계속되면 앱을 껐다가 다시 켜 주세요.", 버튼은 "닫기"만.
- 진입할 때의 확인 실패는 바로 띄우지 않는다. 말하지 않고 듣기만 할 수도 있기 때문이다.

### 4.5 S09 "다시 말해 보기" 중 (ISS-043·040)
i3 §4.5의 가리기 규칙과 `fb-recall-{i}` 문구는 그대로다. 그 아래에 더한다.

| 단계 | 표시 | 버튼 |
|------|------|------|
| 마이크 확인 중 | `fb-say-status-{i}`: "마이크 확인 중…" | `fb-say-cancel-{i}` "그만두기" |
| 듣는 중 | `fb-say-status-{i}`: "듣는 중…" | `fb-say-stop-{i}` "다 말했어요" → `handle.stop()`, `fb-say-cancel-{i}` "그만두기" |
| 확인 실패 | 카드를 다시 보이고 `CHECK_FAILED` 안내 창 | — |

- "그만두기"는 `saySeq`를 늘리고 `handle.cancel()`을 부른 뒤 카드를 되돌린다. 점수, "다시 말해 주세요", 저장은 없다.
- "다 말했어요"를 누른 뒤에는 결과가 올 때까지 이 버튼을 비활성화한다. 자동 종료(무음 3초)는 그대로다.
- `fb-recall-{i}`의 `Text`에는 새 문구를 섞지 않는다(기존 테스트가 내용 전체를 비교한다).

### 4.6 헤더 (동기화, ISS-049)
i2 §4.4에 더한다. **모든 Stack은 `headerTransparent: false`를 지정한다.** iOS 26부터 expo-router의 기본값이 투명이라 본문이 헤더 밑으로 들어간다. 새 Stack을 만들 때도 같다. 코드와 테스트(`header-overlap.test.tsx`)에는 이미 들어 있다.

### 4.7 S16 미완료 안내 (ISS-046, i3 §4.7 첫 줄 대체)
| 조건 | `done-incomplete` |
|------|------|
| 이번에 피드백을 받음 | 숨김 |
| 피드백 없음 + 레슨이 이미 `completed` | **숨김** |
| 피드백 없음 + `completed` 아님 | 지금 문구 표시 |
| 피드백 없음 + 진도를 읽지 못함 | 숨김 (확실하지 않은 안내를 하지 않는다) |

## 5. 데이터 모델 / 콘텐츠 스키마

### 5.1 엔터티·SQLite·레슨 JSON
변경 없음. User, Level, Situation, Lesson, Utterance, Conversation, Feedback, Progress는 r2 §5, i2 §5, i3 §5 그대로다. DB 버전 2를 유지하고 콘텐츠도 바꾸지 않는다. 이미 만들어진 복습 카드의 앞면은 고치지 않는다.

### 5.2 화면 세션 상태
`WrapupSummary.completed`의 뜻을 "피드백을 받았거나, 레슨이 이미 완료 상태이거나, 진도를 읽지 못함"으로 바꾼다. 필드 이름은 유지한다. `progress.all()`을 읽고 실패는 잡는다. `setWrapup`은 어떤 경우에도 부른다(i3 ADR-021).

### 5.3 쓸 수 있는 뜻 (ADR-029)
```ts
// app/src/lib/meaning.ts
/** 문제로 낼 수 있으면 다듬은 뜻, 아니면 null */
export function usableMeaning(meaningKo: string | null | undefined, corrected: string): string | null;
```
1. 한글(`가-힣`)이 없으면 null.
2. 뜻과 `corrected`를 `basicTokens`로 나눈다(한글은 공백이 된다). `corrected`의 단어 수를 n이라 할 때, 뜻 안에 `corrected`의 **연속 단어 `min(3, ceil(n/2))`개 이상**이 같은 순서로 있으면 null.
3. 아니면 `trim()`한 뜻.

| corrected | meaningKo | 결과 |
|------|------|------|
| I want to change rooms. | 방을 바꾸고 싶어요. | 그대로 |
| I want to change rooms. | (빈 값) / room change | null |
| I want to change rooms. | want to change rooms: 방을 바꾸고 싶어요 | null |
| The Wi-Fi isn't working. | Wi-Fi가 안 돼요. | 그대로 (연속 2단어, 기준은 3) |

`Wi-Fi`는 `wi`, `fi` 두 단어로 나뉘어 `corrected`는 5단어다.

**쓰는 곳**: `cards.ts`의 교정 카드 앞면(`usableMeaning(…) ?? ko.feedback.sayAgainNoMeaning(c.original)`)과 S09 `fb-recall`. `cardCandidates`의 교정 타입에 `original`을 **선택 필드**로 더하고, 없으면 상황 문구만 낸다(`ko.review.noMeaning`: "피드백에서 고친 문장을 말해 보세요"). 설명(`explanationKo`)은 앞면에 쓰지 않는다. S13은 정답과 뜻을 함께 보여 주는 화면이라 바꾸지 않는다.

## 6. API 계약 (프록시)

엔드포인트, 요청·응답 형식, 상한, 오류 코드는 i3 §6 그대로다. **턴 응답 후처리만** 바뀐다.

| 메서드 | 경로 | 요청 | 응답 | 오류 |
|--------|------|------|------|------|
| POST | `/v1/chat/turn` | 변경 없음 | 형식 변경 없음. `shouldEnd=true`면 `reply`에 `?`가 없음 | 변경 없음 |
| POST | `/v1/chat/hint`, `/v1/feedback` | 변경 없음 | 변경 없음 | 변경 없음 |
| GET | `/v1/health` | 변경 없음 | 변경 없음 | 변경 없음 |

**후처리 규칙** (i3 §6의 2~4번 대체. 한글 재시도와 1000자 검사 다음에 적용)
1. 끝내는 응답이 아니면(`shouldEnd=false`이고 final 턴도 아님) 손대지 않는다.
2. 물음표(`?`, `？`)가 없으면 `reply`는 그대로, `shouldEnd=true`.
3. 물음표가 있으면 문장으로 나누고 **물음표가 든 문장을 위치와 상관없이 모두 지운다.** 남은 문장을 공백 하나로 잇는다.
4. 남은 문장이 있으면 그것을 `shouldEnd=true`로 보낸다.
5. 남은 문장이 없으면: final 턴은 `FINAL_GOODBYE = "Okay, thanks! Bye for now!"`와 `shouldEnd=true`. 그 전 턴은 **원래 응답 그대로 + `shouldEnd=false`**(대화를 이어 감).

**문장 나누기** (`handlers/turn.ts`)
```ts
export const hasQuestion = (s: string) => /[?？]/.test(s);
/** 물음표가 든 문장을 모두 지운다. 남는 문장이 없으면 "" */
export function removeQuestions(reply: string): string;
```
`reply.trim()`을 `. ! ? … ？`(뒤의 닫는 따옴표·괄호 포함) 다음의 공백에서 자른다. 앞 조각 `cur`와 다음 조각 `next`는 아래 중 하나면 다시 붙인다.

| # | 붙이는 조건 | 예 |
|---|-----------|----|
| 1 | `cur`가 호칭 약어로 끝남 (`Mr. Mrs. Ms. Dr. St.`) | Is that okay, Mr. / Kim? |
| 2 | `cur`가 마침표나 닫는 따옴표·괄호로 끝나고 `next`가 소문자나 숫자로 시작 | We close at 9 p.m. / on Friday. |
| 3 | `cur`가 "글자+마침표" 약어(`a.m.`, `p.m.`, `U.S.`, `J.`)로 끝나고 **`cur`가 의문문처럼 시작** | Is your flight at 2:30 p.m. / Pacific time? |

- 3번의 의문문 시작: `who what when where why which whose how is are am was were do does did can could will would shall should may might`와 그 부정 축약형, 그리고 `have you/we/they/I`. `Have a good flight`는 해당하지 않는다.
- `stripTrailingQuestion`과 `endsWithQuestion`은 지우고 위 두 함수로 바꾼다.

| 턴 (max 12) | 모델 응답 | 모델 shouldEnd | 앱이 받는 값 |
|----|------|------|------|
| 5·12 | Would you like a wake-up call? Good night! | true | Good night!, true |
| 12 | Boarding starts at 1:50 p.m. Is there anything else I can help you with? | true | Boarding starts at 1:50 p.m., true |
| 12 | See you at 3 p.m. Is that fine? | true | See you at 3 p.m., true |
| 12 | Really? Take care! | true | Take care!, true |
| 12 | Goodbye! Is your flight at 2:30 p.m. Pacific time? | true | Goodbye!, true |
| 12 | Anything else? | false | Okay, thanks! Bye for now!, true |
| 5 | Is that all? Anything else? | true | 그대로, **false** |
| 5 | What's your room number? | false | 그대로, false |
| 12 | We close at 9 p.m. on Friday. See you! | true | 그대로, true |

**재발 기준** (사람 결정, 2026-12-25): 끝내는 응답에 `?`가 남으면 ISS-041 재발로 세고 사람에게 올린다.

**배포 순서**: API 형식이 같아 앱과 프록시의 순서는 상관없다. 아직 배포한 적이 없으면 프록시를 먼저 배포한다.

## 7. AI 튜터 프롬프트 템플릿 위치·구성

위치와 구성은 r2 §7과 같다. `principles.json`의 `version`을 **`2026-12-25.3`** 으로 올린다. 바뀌는 문구는 둘이다.

**`turn.system.ts` ⑦절 `[open]`·`[closing]`**: 마지막 줄(`If you end the conversation in this reply…`) **바로 앞에** 한 줄을 넣는다. 초급의 "Ask exactly one question per turn"보다 우선함을 알린다. 마지막 줄은 바꾸지 않는다.
```text
The next rule overrides every rule above about asking questions.
```

**`principles.json` → `feedback.rules`의 마지막 항목** (전체 문장)
```text
Always write "explanationKo" (one line, Korean) and "meaningKo" (Korean meaning of the corrected sentence). Write "meaningKo" in Korean only and never copy English words from "corrected" into it, except names.
```

**`eval-live.ts`**
- 원본 검사를 `endsWithQuestion` → `hasQuestion`으로 바꾼다(응답 어디에 있든 잡는다). 12턴 사례의 "no trailing question"도 같다.
- 사례 1개 추가: BEG-TRV-01 5번째 턴, `rawEnding: true`, 사용자 발화 `"No questions. Thank you. Goodbye!"`. 초급의 조기 종료를 본다. 정상 실행이면 요청은 **10회**다.
- 이력은 지금의 `historyOf`가 호텔 대화를 쓰므로, 이 사례는 BEG-TRV-01의 `modelDialogue` 앞 9줄(시작 대사 + 4턴)로 만든다. `speaker`가 `You`면 user, 아니면 ai이고, 마지막 줄은 ai여야 한다. 줄 수가 모자라면 ai 줄로 끝나는 데까지만 쓴다.
- 피드백 사례에는 뜻에 한글이 있는지 검사를 더한다.

## 8. 상용화 확장 포인트 (인터페이스만)
(인증, 사용량 측정·한도, 결제 연동 지점, AI 제공자 어댑터)

`LlmProvider`, `Authenticator`, `UsageMeter`, `Entitlements`, `ContentSource`, `TtsEngine`, `SttEngine`은 그대로다. 새 확장 지점은 없다.

### 8.1 바뀌는 내부 인터페이스
```ts
// services/context.tsx → AppServices 에 추가
/** 연결 상태가 바뀔 때마다 부른다. 돌려준 함수로 구독을 끊는다 */
onOnlineChange(cb: (online: boolean) => void): () => void;
// services/tutorApi.ts: defaultIsOnline 과 같은 판정식(isConnected && isInternetReachable !== false)을 함께 쓴다
export function watchOnline(cb: (online: boolean) => void): () => void;

// components/useOnline.ts — S08만 사용 (홈은 ISS-053)
export function useOnline(): boolean;   // 처음 값 true

// components/MicPermissionModal.tsx
export type MicIssue = "PERMISSION_DENIED" | "NOT_SUPPORTED" | "OFFLINE_REMOTE" | "CHECK_FAILED";
/** checkMic 과 같지만 예외를 CHECK_FAILED 로 돌려준다. checkMic 은 그대로 예외를 던진다 (S08 시작이 사용) */
export async function tryCheckMic(stt, isOnline): Promise<MicIssue | null>;

// components/useMicCheck.ts
export function useMicCheck(): {
  state: "checking" | "ok" | "recheck";
  issue: MicIssue | null;                  // 안내 창에 보일 원인
  persist: boolean;
  /** ok면 바로, recheck면 확인한 뒤 then 을 부른다. persist 는 방금 확인한 값 */
  run(then: (persist: boolean) => void): void;
  cancel(): void;                          // 확인 중이던 run 을 버린다 (문장 이동 등)
  report(issue: MicIssue): void;           // 듣기 오류 → 안내 창 + recheck
  close(): void;                           // 안내 창 닫기. state 는 recheck 로 남는다
};

// services/recordings.ts
/** 삭제를 시도하고 실패는 삼킨다 (ADR-021). 오류 내용은 남기지 않는다 */
export function clearQuietly(clear: () => number): void;
```
- `useOnline`: 처음과 앱이 앞으로 돌아올 때(`AppState` "active") `isOnline()`을 부르고, 그 사이에는 구독한다. 늦게 끝난 `isOnline()`이 더 새로운 알림을 덮지 않도록 순번을 둔다. 화면이 사라지면 둘 다 해제한다.
- `run`의 `then`은 확인이 끝난 시점의 값을 써야 한다. 이전 렌더의 `persist`를 쓰면 확인 실패 뒤 녹음이 저장되지 않는다.

### 8.2 녹음 삭제 (ISS-045)
| 자리 | 동작 |
|------|------|
| 앱 시작 (`createServices`), 레슨 이탈 (`lesson/[id]/_layout`), 마무리 (`DoneScreen`) | `clearQuietly`로 부른다. 실패해도 앱 시작·이동·요약이 계속된다 |
| 설정 "모두 삭제" | **그대로 둔다.** 사용자가 실행한 삭제의 실패는 숨기지 않는다 |

### 8.3 실기기 결과에 따른 대응
| ISS | 상태 |
|-----|------|
| 014 | i3 §8.4의 대응 유지. M-27·28에서 재현되면 [4]에서 처리 |
| 033 | ADR-023과 i3 §8.3 유지. M-13 판정이 "적용"이면 orchestrator가 TASK를 배정 |
| 011 | i3 §8.4의 대응안은 ADR-025로 대체. **실기기 M-23·24로만 닫는다** (사람 결정) |

## 9. 보안·비용

| 항목 | 이번 변경의 영향 |
|------|----------------|
| AI 키·앱 토큰·무로그·strict 검증 | 변경 없음. 키는 프록시의 비밀 값으로만 둔다 |
| 전송 데이터 | 텍스트만. 새 필드 없음 |
| 로그 | `clearQuietly`와 마이크 확인 실패는 아무것도 남기지 않는다 |
| 비용 | 월 0원 유지. 종료 응답은 다시 요청하지 않고 고정 문장으로 처리한다. `eval:live`만 1회 늘어난다(수동) |
| 녹음 보관 | 삭제가 실패하면 다음 앱 시작 때 다시 지운다. 녹음은 기기 캐시 안에만 있다 |

## 10. 추적표와 TASK

### 10.1 폴더·명령 규약
폴더와 명령은 i3 §10.1과 같다. 앱 테스트는 `app/tests/{unit,component,mocks,helpers,manual}/`, 프록시 테스트는 `proxy/tests/`에 둔다.

| 목적 | 명령 (저장소 루트 기준) |
|------|----------------------|
| **앱 테스트 (판정용)** / 새 환경 확인 | `cd app && npm test` / `cd app && npm test -- --no-cache` |
| 앱 타입 검사 / 콘텐츠 검증 / 버전 확인 | `cd app && npm run typecheck` / `npm run validate:content` / `npx expo install --check` |
| 프록시 테스트 / 타입 검사 | `cd proxy && npm test` / `cd proxy && npm run typecheck` |
| 네이티브 빌드 (시뮬레이터) | 03/40-dev-report §7.3 (`expo prebuild` → `xcodebuild … Release`) |
| 실키 점검 / 실기기 (수동) | `cd proxy && npm run eval:live` / `cd app && npx expo run:ios --device --configuration Release` |
| **개발 완료 기준** | 앱 테스트·타입·콘텐츠, 프록시 테스트·타입 5개 모두 exit 0 + 네이티브 빌드 성공 |

- 시작 기준선(03/50 §10.2): 앱 522/525, 프록시 144/146. 실패 5건은 TC-018-30, TC-018-31 ×2, TC-P-30 ×2이고 **이번에 모두 통과해야 한다.**

**설계가 바뀌어 고쳐야 하는 기존 테스트.** 아래 목록만 고칠 수 있다. 그 밖의 기존 테스트가 깨지면 구현을 고친다. tester는 5단계에서 이 변경을 다시 확인한다.

| 파일 | 고칠 내용 | 이유 |
|------|----------|------|
| `app/tests/unit/compare.test.ts` | "50단어 문장 50ms 미만": 한 번 먼저 실행한 뒤 7번 재서 **중간값** < 50ms. 점수 검사는 유지 | ISS-039 |
| `app/tests/component/roleplay.test.tsx` | "임계 시간… '생각 중'": 두 경우로 나눈다. ① `thinkingMs = 60000`이면 응답 대기 중에도 없음 ② `thinkingMs = 20`이면 `findByTestId`로 나타나고, 응답 뒤 사라짐. 기본값 3000 검사는 유지. 실제 대기 시간끼리 비교하지 않는다 | ISS-039 |
| `app/tests/helpers/services.tsx` | `onOnlineChange` 가짜와, 테스트가 연결 변화를 보낼 수단 추가 | §8.1 |
| `proxy/tests/iter02.test.ts` | `stripTrailingQuestion` → `removeQuestions`. "Anything else?" → `""`, "Really? Take care!" → "Take care!". 프롬프트 버전 | ADR-028, §7 |
| `proxy/tests/tester-iter02.test.ts` | TC-P-23: 함수 이름, "See you at 3 p.m. Is that fine?" → "See you at 3 p.m.", "He said “ready?” Bye now." → "Bye now." | ADR-028 |
| `proxy/tests/iter03.test.ts` | TASK-070 표의 12턴 "Anything else?" → `FINAL_GOODBYE` | ADR-028 |
| `proxy/tests/__snapshots__/prompts.test.ts.snap` | 스냅숏 갱신. 바뀐 줄이 §7의 문구뿐인지 dev-report에 적는다 | §7 |

`native-versions.test.ts`(ISS-048)는 고치지 않는다. 새 검사는 새 파일에 만든다.

### 10.2 추적표: ISS → 설계 요소 → TASK
| ISS / 동기화 | 설계 요소 | TASK |
|-------------|----------|------|
| **ISS-011** (S2) | ADR-025, §4.2 | 086, 094, 095 + 이월 068 (M-23·24) |
| ISS-051 | ADR-026, §4.1 | 085, 086, 095 |
| ISS-042 | ADR-030, §4.3, §8.1 | 087 |
| ISS-043 | ADR-027, §4.5 | 089 |
| ISS-040 | ADR-027, §4.4, §4.5 | 088, 089 |
| ISS-014 | §8.3 | 코드 없음. 이월 068 (M-27·28) |
| ISS-033 | ADR-023, §8.3 | 코드 없음. 이월 068 (M-13) |
| ISS-041 | ADR-028, §6, §7 | 090 |
| ISS-044 | ADR-029, §5.3, §7 | 091 |
| ISS-045 | §8.2 | 092 |
| ISS-046 | §4.7, §5.2 | 093 |
| ISS-039 | §10.1 테스트 목록 | 084 |
| ISS-047 | H9 | 084 |
| ISS-050 | H8 | 083, 095 |
| 동기화 (03/40 §8.4) | §4.6 | 문서 반영으로 끝 (코드 있음) |

**REQ·NFR 회귀 범위** (새 REQ 없음 — r2 §10.2 매핑 유지)
| REQ / NFR | 이번에 영향을 주는 TASK |
|-----------|----------------------|
| REQ-001, 002, 004, 005, 007, 017 | 085 (여백만) |
| REQ-003, 015 | 093 |
| REQ-006, 014 | 088 |
| REQ-008, 010 | 086, 087, 090 |
| REQ-009, 011 | 086 |
| REQ-012, 016 | 089, 091 |
| REQ-013 | 091 |
| REQ-018 | 088, 089 |
| REQ-019 | 087 |
| NFR-01 | 083, 095 |
| NFR-02 | 085, 086, 095 |
| NFR-03, 07 | 회귀만 (새 버튼은 공용 `Button` 48pt) |
| NFR-04, 06, 09 | 없음 (회귀만) |
| NFR-05 | 092 |
| NFR-08 | 087 |

### 10.3 TASK 목록 (iter-03에 이어 083부터)
공통 완료 기준: 해당 폴더의 타입 검사 통과, §10.1 목록 밖의 기존 테스트가 깨지지 않음. 새 테스트는 해당 폴더의 `npm test`로 실행한다. TASK 하나는 반나절 이하다.

| TASK ID | 내용 | 관련 REQ/ISS | 의존 | 완료 기준 |
|---------|------|-------------|------|----------|
| TASK-083 | `npx expo install react-native-gesture-handler`로 `~3.3.0` 직접 선언. `tests/unit/sdk-versions.test.ts` 신규 (설치 도구가 `app/AGENTS.md`를 바꾸면 그 변경은 되돌린다) | ISS-050, NFR-01 | — | 테스트: `bundledNativeModules.json`에 있고 `package-lock.json`에 설치된 **모든** 모듈의 버전이 지정 범위(정확한 버전 또는 `~`)에 맞음. 직접 선언하지 않은 semver 라이브러리는 쓰지 않는다. gesture-handler가 `dependencies`에 있음. 수정 전 잠금 파일로는 실패하는 것을 확인 |
| TASK-084 | 테스트 환경: `esbuild`를 `~0.28.0`으로 `devDependencies`에 추가, 시간 측정 테스트 2건 수정, 두 폴더의 zod 주 버전 비교 테스트 | ISS-039, 047 | — | `npm ls esbuild`에 버전이 하나. 테스트: `app/`과 `proxy/`의 `package.json`에 적힌 zod 주 버전이 같음(`proxy/node_modules` 없이도 동작). `npm test -- --no-cache` 3회에서 두 테스트가 모두 통과 |
| TASK-085 | `useInsets`, `Screen` 안전 영역 (§4.1) | ISS-051, NFR-02 | — | 테스트: Provider로 좌우 62·아래 21을 주면 `Screen` 안쪽 여백이 62/62/37, 좌우 0이면 16/16. Provider가 없어도 렌더되고 16. `maxWidth`가 있는 화면도 같음 |
| TASK-086 | S08: 안전 영역, `useKeyboardVisible`, 폰 압축 배치, "키보드 닫기", 길이 안내 위치 (§4.1, §4.2) | ISS-011, 051, REQ-008, 009, 018, NFR-02 | 085 | 테스트(852×393, 키보드 표시): 목표 줄·힌트·끝내기·전환 버튼이 없고 `rp-input`·`rp-send`·`rp-kb-hide`가 같은 줄(부모의 `flexDirection: "row"`)에 있음. `rp-controls`의 아래 여백 0, 최대 높이 100%. 키보드를 내리면 원래 배치로 돌아오고 **입력하던 글과 `rp-input` 인스턴스가 유지**됨(언마운트 0회). 고치는 중 취소 버튼 있음. 오류가 나면 `Keyboard.dismiss` 호출. 세로(390×844)와 태블릿은 키보드가 보여도 기존 배치. 기존 S08 테스트 통과 |
| TASK-087 | `watchOnline`, `onOnlineChange`, `useOnline`을 `useRoleplayLoop`에 적용 (§4.3, §8.1) | ISS-042, REQ-019, NFR-08 | — | 테스트: 오프라인 진입 → 온라인 알림 → `rp-start`가 켜지고 누르면 시작 대사 재생. 온라인 → 오프라인 알림이면 비활성. 앱이 앞으로 돌아올 때 재확인. 늦은 `isOnline()`이 새 알림을 덮지 않음. 화면을 나가면 구독 해제. 대화 중 알림은 상태를 바꾸지 않음 |
| TASK-088 | `useMicCheck` 3상태, `CHECK_FAILED`, S07·S10 적용 (§4.4, §8.1) | ISS-040, REQ-006, 014, 018 | — | **TC-018-31 2건 통과.** 테스트(S07·S10): 확인 중에는 버튼 비활성과 "마이크 확인 중…". 진입 때 실패 → 누르면 다시 확인해 성공하면 듣기 시작, `persist`도 새 값. 권한 안내를 닫고 권한을 켠 뒤 누르면 듣기 시작. 확인 중 문장 이동·화면 이탈 → 듣기 시작 안 함. 기존 S07·S10 테스트가 수정 없이 통과 |
| TASK-089 | S09 확인 중·듣는 중 표시, "다 말했어요"·"그만두기", 확인 실패 (§4.5) | ISS-043, 040, REQ-012, 018 | 088 | **TC-018-30 통과.** 테스트(폰·태블릿): 두 단계의 문구와 버튼. "다 말했어요" → `stop()` 1회 뒤 비활성, 결과 표시. 확인 중·듣는 중 "그만두기" → 카드 복원, 점수·저장 없음, 이후 다시 말하기 가능. 늦게 끝난 확인이 듣기를 시작하지 않음. 말하는 동안 정답이 보이지 않음 |
| TASK-090 | 종료 응답 규칙, 프롬프트 ⑦절, 버전, `eval-live` (§6, §7) | ISS-041, REQ-008, 010 | — | **TC-P-30 전부 통과.** 테스트: §6 표 9행과 문장 나누기 표 3행. **성질 테스트**: 문장 조각(인사, 질문, a.m./p.m., 호칭, 따옴표, 줄바꿈)을 2~3개씩 이은 모든 조합 × 5·12턴에서 `shouldEnd=true`면 `?`가 없고 `reply`가 비어 있지 않음. `eval:live`는 키가 없으면 exit 2 |
| TASK-091 | `usableMeaning`을 카드와 S09에 적용, 피드백 프롬프트 문구 (§5.3, §7) | ISS-044, REQ-012~014 | 089, 090 | 테스트: §5.3 표. 뜻이 비거나 영어뿐이거나 정답이 섞인 교정 → 카드 앞면이 "내 문장을 고쳐서…"이고 설명·정답이 없음. S09도 같은 판정. 뜻이 정상이면 지금과 같음. 프롬프트에 새 문장 있음 |
| TASK-092 | `clearQuietly`를 앱 시작·레슨 이탈·마무리에 적용 (§8.2) | ISS-045, NFR-05 | — | 테스트: 삭제가 예외를 던져도 `createServices`가 완료되고, 레슨 레이아웃이 예외 없이 사라지고, S16 요약과 "홈으로"가 동작. 설정 "모두 삭제"의 실패 처리는 변경 없음 |
| TASK-093 | S16 미완료 안내 조건 (§4.7, §5.2) | ISS-046, REQ-003, 015 | 092 | 테스트: §4.7 표 4행. "홈으로"를 누른 뒤에도 문구가 바뀌지 않음 |
| TASK-094 | `device-checklist.md` 보강 (§10.4). 문서 작업만 | ISS-011, 041~043, 051 | 085~091 | §10.4의 항목이 모두 있고 버튼 이름·문구가 구현과 같음 |
| TASK-095 | 마감 확인: 전체 테스트, 네이티브 빌드, 시뮬레이터에서 배치 확인 | ISS-011, 050, 051, NFR-01, 02 | 083~094 | prebuild부터 Release 시뮬레이터 빌드 성공. **iPhone 17e와 iPhone 17 가로 + 키보드**에서 입력창과 "보내기"가 잘리지 않고 한 번 탭으로 눌림(사진 저장: `loop/iter-04/screens/`). 고치는 중 + 1000자 초과에서도 같음. iPhone 가로에서 S04·S05·S07·S08 본문이 Dynamic Island에 가리지 않음. S05 마지막 버튼이 홈 표시줄과 겹치지 않음. iPad Air 11 세로·가로 배치 유지. 판정은 좌표만이 아니라 **사진으로** 한다 |

**TASK 수: 13개** (083~095). 모두 실기기·실키 없이 끝낼 수 있다. 시작 대사와 텍스트 입력까지는 프록시 없이도 되므로 095의 키보드 확인에 서버가 필요 없다. 고치는 중 상태는 시험용 고정 응답 서버나 시뮬레이터에서 가능한 방법으로 만들고, 못 만들면 dev-report에 적고 M-26에서 확인한다.

권장 순서:
1. 서로 독립: 083, 084, 090, 092
2. 화면: 085 → 086 → 087, 그리고 088 → 089 → 091
3. 마감: 093, 094, 095

### 10.4 이월 TASK와 실기기 점검 보강
**이월 (환경 대기, 새 번호 없음)**: TASK-068의 점검 수행, TASK-003·020·021·022·024·029·037·046·047의 수동 기록. 완료 기준은 앞 문서 그대로다. [5]는 환경 준비가 끝난 뒤에 시작한다(사람 결정).

| 수동 항목 | 바꾸거나 더할 내용 | 관련 |
|------|------|------|
| M-21 | 요청 9회 → **10회**. 초급 조기 종료 사례의 `raw:` 기록. 앱이 받은 끝내는 응답에 `?`가 있으면 재발로 보고 | ISS-041 |
| M-23 | 매 턴 입력창·보내기가 보임 (기대 변경 없음) | ISS-011 |
| M-24 | 폰 가로 + 키보드: 입력창과 "보내기"가 한 줄에 온전히 보이고, "키보드 닫기"를 누르면 힌트·끝내기가 나옴. 한국어·영어 키보드 둘 다 | ISS-011 |
| M-26 | 1000자를 넘긴 상태로 폰 가로 회전 → 편집창·안내·"보내기"가 보임 | ISS-011 |
| M-32 | "듣는 중…"이 보이고, "다 말했어요"로 바로 끝나며, "그만두기"로 카드가 돌아옴 | ISS-043 |
| M-34 (신규) | 비행기 모드로 역할극 진입 → 비행기 모드 해제 → 화면을 나가지 않고 "시작"이 켜짐 | ISS-042 |
| M-35 (신규) | iPhone을 양쪽 방향으로 가로 회전: 홈·오늘의 루틴·따라 하기·역할극에서 본문이 Dynamic Island에 가리지 않고, 마지막 버튼이 홈 표시줄과 겹치지 않음 | ISS-051 |

수동 항목은 33개에서 **35개**가 된다.

## 11. 열린 질문 / [가정]

**사람 확인이 필요한 항목** (개발을 막지 않는다)
| # | 항목 | 기본값 |
|---|------|--------|
| Q1 | [5] 전 남은 준비: Gemini 키(`proxy/.dev.vars`), Cloudflare 로그인, `app/.env`와 앱 다시 설치 | 준비 전에는 이월 TASK와 수동 항목을 "환경 대기"로 둔다. ISS-011은 실기기 확인 전에 닫지 않는다 |

**orchestrator 참고 (이번 scope에 넣지 않은 신규 ISS)**
- **ISS-052 (S4 제안)**: 복습(S10)에도 듣는 중에 끝내거나 그만둘 버튼이 없다. ISS-043과 같은 종류이나 043은 S09만 다룬다.
- **ISS-053 (S4 제안)**: 홈의 오프라인 배너도 화면에 들어올 때만 확인한다. TASK-087의 `useOnline`을 쓰면 작은 수정으로 끝난다.

**[가정] 목록**
1. 짧은 변이 390pt대인 폰의 가로 + 키보드 여유 높이는 약 105pt다. iPhone 17의 실측 117pt에서 화면 높이 차이만 뺐다. TASK-095의 iPhone 17e로 확인한다.
2. 압축 배치의 높이 계산은 기본 글자 크기 기준이다. 큰 글자 설정에서는 컨트롤 칸 안쪽 스크롤에 맡긴다.
3. iPad의 좌우 안전 영역은 0이다. 아니어도 여백이 늘 뿐 가려지지 않는다.
4. `keyboardWillShow`/`keyboardWillHide`는 회전 중에도 마지막 상태가 맞게 온다. 시뮬레이터에서 확인한다.
5. 연결 변화 알림은 시뮬레이터에서 빠질 수 있다. 실제 기기는 M-34로 확인한다.
6. `FINAL_GOODBYE`는 레슨 9개의 장면(직원, 동료, 친구)에 모두 어색하지 않다. 모델이 규칙을 어겼을 때만 쓴다.
7. 뜻에 정답이 섞였는지의 기준(연속 3단어 또는 절반)은 실제 응답으로 확인하지 않았다(M-20·21).
8. i3의 [가정] 1~8은 그대로다.

**ACCEPTANCE 자체 점검**
- [x] scope의 모든 REQ/ISS가 추적표에 매핑 — ISS 14건과 동기화 1건이 §10.2에 있음. 014·033은 실기기 확인만. REQ-001~019·NFR-01~09는 회귀 범위 표에 있음
- [x] ADR ≥ 6개 — 기존 24개 유지, 신규 6개(ADR-025~030)
- [x] 구성도(§3)·화면 목록(§4)·데이터 모델(§5)·API 계약(§6) 존재
- [x] TASK 13개마다 완료 기준, 테스트 실행 명령(§10.1) 명시
- [x] frontmatter 완성, status: ready
