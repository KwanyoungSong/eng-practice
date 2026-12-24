---
doc_id: iter-01/21-lessons
stage: prd
iteration: 1
author_agent: planner
inputs: [iter-01/20-prd]
status: ready
next_agent: developer
updated: 2026-12-24
---

# 21. MVP 레슨 콘텐츠 완성본 (나머지 8개)

> 근거: 20-prd §4.1(레슨 ID·제목·장면·목표 표현), §5(샘플 INT-TRV-01 양식), §6(AI 튜터 대화 원칙), 게이트 A 결정 D3.
> 샘플 레슨 **INT-TRV-01은 20-prd §5에 있다**. 이 파일과 합쳐 MVP 레슨 9개(9칸 × 각 -01)가 된다.
> 표기: `[가정]` = planner가 정한 기본값. 영어는 미국 영어(20-prd §6 공통 6).

## 0. 공통 규칙 (8개 레슨 모두 적용)

**레슨 구성** (20-prd §5와 같음): ① 모범 대화(듣기, REQ-005) ② 따라 하기 문장 8개(REQ-006) ③ AI 대화 시나리오 — AI 역할 / 사용자 목표 / 시작 대사 / 성공 조건 / AI 진행 규칙(REQ-008·010) ④ 피드백 기준(REQ-006·012).

**레슨 목록**
| 레슨 ID | 레벨 | 상황 | 제목 | 절 |
|---------|------|------|------|----|
| BEG-BIZ-01 | 초급 | 비즈니스 | 첫 화상 미팅 인사·자기소개 | §1 |
| BEG-DAY-01 | 초급 | 일상 | 카페에서 주문하기 | §2 |
| BEG-TRV-01 | 초급 | 여행 | 공항 체크인 | §3 |
| INT-BIZ-01 | 중급 | 비즈니스 | 회의에서 의견 말하기·동의/반대 | §4 |
| INT-DAY-01 | 중급 | 일상 | 교환·환불하기 | §5 |
| ADV-BIZ-01 | 고급 | 비즈니스 | 가격·조건 협상 | §6 |
| ADV-DAY-01 | 고급 | 일상 | 영화·취미 의견 나누기 | §7 |
| ADV-TRV-01 | 고급 | 여행 | 분실물 신고 | §8 |
| (INT-TRV-01) | 중급 | 여행 | 호텔 방 문제 해결 | 20-prd §5 |

**레벨별 작성 기준** (20-prd §6을 콘텐츠에 적용한 값)
| 항목 | 초급 | 중급 | 고급 |
|------|------|------|------|
| 따라 하기 문장 길이 | 2~9단어, A1–A2 단어 | 5~15단어, A1–B2 단어 | 8~17단어, 관용·완곡 표현 포함 |
| AI 시작 대사·턴 | 1~2문장, 문장당 ≤12단어, 질문 1개, 필요하면 선택지 | 2~3문장, ≤40단어, 열린 질문 | ≤60단어, 자연스러운 구어 |
| 장애물 | 없음 (정해진 순서의 질문만) | 1개 | 2개 이상 |
| 피드백 설명 | 한국어 뜻 + 한국어 설명 기본 표시 | 한국어 한 줄 | 영어 한 줄(뉘앙스), 한국어는 "한국어로 설명"을 누를 때만 |

**고정 정보 `[가정]`**: 원칙 7(사용자 개인정보를 묻지 않음)에 따라, 시나리오에 이름·예약 정보·일정 같은 사실이 필요하면 "사용자 목표" 화면 문구 안에 **[내 정보]** 줄로 준다. 사용자는 다른 이름·숫자를 써도 된다. 별도 화면 필드를 추가하지 않고 사용자 목표 텍스트의 일부로 표시한다.

**공통 판정** (20-prd §5.3 그대로)
- 따라 하기: 단어 일치율 ≥80% 통과 / 60–79% 다시 해 보기 권장 / <60% 다시 해 보기. 대소문자·문장부호 무시. 숫자는 숫자·영어 단어 표기를 같게 본다. 레슨별 "동일 취급"은 각 절의 피드백 기준에 적었다.
- 대화 후: 성공 조건 C1~C4 모두 = 성공, 3개 = 거의 성공, 2개 이하 = 다시 도전 권장. 최대 12턴. 교정 최대 3개, 우선순위 ①의미 전달 방해 ②목표 표현 미사용·오용 ③반복 문법 오류 ④공손도·자연스러움. STT 인식 오류로 보이는 단어는 교정하지 않는다. 교정 0개면 "교정할 표현이 없어요" + 대안 표현 1개.
- 힌트(REQ-011) 후보: 각 레슨의 목표 표현 5개와 따라 하기 문장에서 대화 맥락에 맞는 것 1~2개.

---

## 1. BEG-BIZ-01 첫 화상 미팅 인사·자기소개

(초급 A1–A2, 비즈니스) — 해외 협력사 담당자와 처음 하는 화상 미팅. 회의 시작 전 인사하고 이름·팀·하는 일을 짧게 소개한다. 근거: 20-prd §4.1, 10-research §3 비즈니스.

**목표 표현**: "Nice to meet you." / "I'm Jihoon from the marketing team." / "I work on our mobile app." / "How's your day going?" / "Thanks for joining today."

**모범 대화 (듣기 단계, REQ-005)**
| # | 화자 | 영어 | 한국어 뜻 |
|---|------|------|----------|
| 1 | Emma | Hi! Can you hear me okay? | 안녕하세요! 제 목소리 잘 들리세요? |
| 2 | Jihoon | Yes, I can hear you. Hi, I'm Jihoon from the marketing team. | 네, 잘 들려요. 안녕하세요, 마케팅팀 지훈이에요. |
| 3 | Emma | Nice to meet you, Jihoon. I'm Emma. I'm the project manager. | 반가워요, 지훈 씨. 저는 엠마예요. 프로젝트 매니저예요. |
| 4 | Jihoon | Nice to meet you, too. How's your day going? | 저도 반가워요. 오늘 하루 어떠세요? |
| 5 | Emma | Pretty good, thanks. So, what do you do on your team? | 꽤 좋아요, 고마워요. 그럼 팀에서 어떤 일을 하세요? |
| 6 | Jihoon | I work on our mobile app. Thanks for joining today. | 저희 모바일 앱 일을 해요. 오늘 참석해 주셔서 감사해요. |
| 7 | Emma | Of course! Okay, let's get started. | 당연하죠! 자, 시작할까요. |

### 1.1 따라 하기 문장 (8)
| # | 문장 | 한국어 뜻 | 포인트 (화면 표시) |
|---|------|----------|------------------|
| 1 | Hi! Can you hear me okay? | 안녕하세요! 제 목소리 잘 들리세요? | 화상 미팅 첫마디. "okay"에서 끝을 올리기 |
| 2 | Nice to meet you. | 만나서 반가워요. | "meet you"를 붙여서 "미츄"처럼 |
| 3 | I'm Jihoon from the marketing team. | 마케팅팀 지훈이에요. | 이름 자리에 내 이름을 넣어도 돼요. "from the"는 약하게 |
| 4 | I work on our mobile app. | 저희 모바일 앱 일을 해요. | "work on ~" = ~을 맡아서 일하다 |
| 5 | How's your day going? | 오늘 하루 어떠세요? | 인사 뒤에 자주 하는 질문. "How's"는 한 덩어리로 |
| 6 | Pretty good, thanks. How about you? | 꽤 좋아요, 고마워요. 그쪽은요? | 대답하고 "How about you?"로 되묻기 |
| 7 | Sorry, could you say that again? | 죄송해요, 다시 말씀해 주시겠어요? | 못 알아들었을 때 쓰는 말 |
| 8 | Thanks for joining today. | 오늘 참석해 주셔서 감사해요. | "for" 뒤에는 -ing. 회의 시작 전 인사 |

### 1.2 AI 대화 시나리오
| 항목 | 내용 |
|------|------|
| AI 역할 | 미국 협력사의 프로젝트 매니저 **Emma** (시애틀, 지금은 아침). 밝고 친절하며 천천히, 짧게 말한다. 첫 화상 미팅이 시작되기 전 2~3분 동안 인사와 자기소개를 나눈다. 자기 정보: Emma, project manager, 이 프로젝트를 맡은 지 2주 |
| 사용자 목표 (화면 표시, 한국어) | 처음 만나는 협력사 담당자와 ① 인사하고 이름·팀을 소개하고 ② 내가 하는 일을 한 문장으로 말하고 ③ 상대에게 질문을 1개 이상 하고 ④ 참석해 줘서 고맙다고 말하며 회의를 시작하세요. **[내 정보]** 이름: Jihoon(내 이름을 써도 돼요) / 팀: 마케팅팀 / 하는 일: 모바일 앱 |
| 시작 대사 (AI) | "Hi! Can you hear me okay?" |
| 성공 조건 | C1 인사 + 이름과 팀(또는 부서)을 말함 ("I'm … from …" / "I'm on the … team" / "I'm in …") / C2 하는 일을 한 문장으로 말함 ("I work on…" / "I'm in charge of…" / "I make…") / C3 상대에게 질문을 1개 이상 함 ("How's your day going?" / "How about you?" / "What do you do?") / C4 참석 감사 또는 시작 인사로 마무리 ("Thanks for joining" / "Thank you for your time" / "Let's get started"). 판정·최대 턴은 §0 공통. 10턴이 되도록 C4가 없으면 AI가 "Okay, should we get started?"로 마무리를 유도 |
| AI 진행 규칙 | 한 턴에 1~2문장, 질문 1개. 사용자가 이름만 말하면 "Nice to meet you! What team are you on?". 하는 일을 말하지 않으면 "What do you do on your team?" — 답이 없으면 선택지 "Do you work on the app or the website?". 사용자가 질문을 하지 않고 대화가 멈추면 장면 실마리 "It's early morning here in Seattle." (안부 질문을 끌어냄). 사용자의 실제 이름·연락처는 묻지 않는다(이름은 [내 정보] 또는 사용자가 먼저 말한 것만 사용) |

### 1.3 피드백 기준
**따라 하기**: §0 공통 판정. 3번 문장의 "Jihoon" 자리는 사용자가 다른 이름을 말해도 일치로 본다 `[가정]`. "okay"="OK" 동일 취급.

**대화 후 피드백** (초급: 한국어 뜻·설명 기본 표시, 고친 문장은 쉬운 문장으로)
1. 목표 달성: C1~C4 각각 달성/미달성 + 해당 발화 인용.
2. 잘한 점 예시: "I work on our mobile app."처럼 하는 일을 한 문장으로 분명하게 말했어요.
3. 이 레슨에서 중점으로 볼 오류: be동사와 일반동사를 같이 쓰는 오류(I am work), 팀 앞 관사·전치사, "for" 뒤 동사 형태.
4. 교정 항목 예시:
   | 내 원문 | 고친 문장 | 더 자연스러운 표현 | 설명 (한국어 한 줄) |
   |---------|----------|------------------|-------------------|
   | "I am work in marketing team." | "I work in marketing." | "I'm on the marketing team." | am과 work는 같이 쓰지 않아요. 팀 앞에는 the를 써요 |
   | "My name is Jihoon. I am marketing." | "I'm Jihoon. I'm in marketing." | "I'm Jihoon from the marketing team." | "I am marketing"은 "내가 마케팅이다"라는 뜻이 돼요. in을 넣어요 |
   | "Thank you for join." | "Thank you for joining." | "Thanks for joining today." | for 뒤에는 -ing 형태를 써요 |
5. 교정 0개일 때 대안 표현: "It's great to finally meet you." (드디어 만나서 반가워요)

---

## 2. BEG-DAY-01 카페에서 주문하기

(초급 A1–A2, 일상) — 카페 카운터에서 음료 크기·종류를 고르고, 매장/포장을 말하고, 카드로 계산한다. 근거: 20-prd §4.1, 10-research §3 일상. 페르소나 P2.

**목표 표현**: "Can I get a small latte, please?" / "For here, please." / "Can I pay by card?" / "No sugar, please." / "That's all, thanks."

**모범 대화 (듣기 단계, REQ-005)**
| # | 화자 | 영어 | 한국어 뜻 |
|---|------|------|----------|
| 1 | Barista | Hi there! What can I get you? | 안녕하세요! 뭐 드릴까요? |
| 2 | Customer | Hi. Can I get a small latte, please? | 안녕하세요. 작은 사이즈 라떼 주세요. |
| 3 | Barista | Sure. Hot or iced? | 네. 따뜻한 걸로요, 아이스로요? |
| 4 | Customer | Hot. No sugar, please. | 따뜻한 걸로요. 설탕은 빼 주세요. |
| 5 | Barista | Got it. Anything else? | 알겠습니다. 더 필요하신 건요? |
| 6 | Customer | That's all, thanks. Can I pay by card? | 그거면 돼요, 고마워요. 카드로 계산해도 되나요? |
| 7 | Barista | Of course. Is that for here or to go? | 그럼요. 드시고 가세요, 가져가세요? |
| 8 | Customer | For here, please. | 먹고 갈게요. |

### 2.1 따라 하기 문장 (8)
| # | 문장 | 한국어 뜻 | 포인트 (화면 표시) |
|---|------|----------|------------------|
| 1 | Hi. Can I get a small latte, please? | 안녕하세요. 작은 사이즈 라떼 주세요. | 주문할 때 가장 흔한 말. "Can I get a"를 이어서 "캐나이 게러" |
| 2 | Hot, please. | 따뜻한 걸로 주세요. | "Hot or iced?"에 대한 대답 |
| 3 | No sugar, please. | 설탕은 빼 주세요. | 빼 달라고 할 때 "No ~, please" |
| 4 | Can I get a small latte and a muffin? | 작은 라떼랑 머핀 하나 주세요. | 두 개를 시킬 때 "and"로 잇기 |
| 5 | That's all, thanks. | 그거면 돼요, 고마워요. | "Anything else?"에 대한 대답 |
| 6 | Can I pay by card? | 카드로 계산해도 되나요? | "by card" — 카드로 |
| 7 | For here, please. | 먹고 갈게요. | 포장은 "To go, please." |
| 8 | Sorry, how much was that? | 죄송해요, 얼마라고 하셨죠? | 금액을 못 들었을 때. "how much"에 힘주기 |

### 2.2 AI 대화 시나리오
| 항목 | 내용 |
|------|------|
| AI 역할 | 동네 카페 바리스타 **Mia**. 친절하고 밝다. 메뉴: latte, americano, cappuccino, tea / 크기 small·medium·large / small latte $4.50, muffin $3.25. 카드·현금 모두 된다. 질문은 정해진 순서로 한 번에 하나씩 한다: 음료·크기 → hot/iced → sugar → anything else → for here/to go → 금액 |
| 사용자 목표 (화면 표시, 한국어) | 카페에서 ① 작은 사이즈 라떼를 주문하고 ② 따뜻한 것/차가운 것, 설탕 여부를 대답하고 ③ 먹고 갈지 가져갈지 말하고 ④ 카드로 계산하고 인사로 마무리하세요 |
| 시작 대사 (AI) | "Hi there! What can I get you?" |
| 성공 조건 | C1 음료와 크기를 요청 형태로 주문 ("Can I get…?" / "I'd like…" / "…, please") / C2 hot/iced와 설탕 질문에 둘 다 답함 / C3 매장/포장을 말함 ("For here" / "To go") / C4 카드 결제를 말함 ("Can I pay by card?" 또는 AI가 "Cash or card?"라고 물은 뒤 "Card, please.") + 감사 인사("Thanks" / "Thank you"). 판정·최대 턴은 §0 공통. 대개 6~8턴에 끝난다 |
| AI 진행 규칙 | 한 턴 1~2문장, 문장당 12단어 이하, 질문 1개. 사용자가 크기를 말하지 않으면 "Sure. Small, medium, or large?". 사용자가 결제 방법을 말하지 않고 금액에서 멈추면 "That's $4.50. Cash or card?". 사용자가 다른 음료를 시키면 그 음료로 진행한다(C1 인정). 인식이 안 되면 "Sorry, what was that?"으로 1회 되묻고 쉬운 선택지("A latte?")를 준다 |

### 2.3 피드백 기준
**따라 하기**: §0 공통 판정. "iced"="ice" 인식 결과는 일치로 본다(발음상 구분이 어려움) `[가정]`.

**대화 후 피드백** (초급: 한국어 뜻·설명 기본 표시)
1. 목표 달성: C1~C4 각각 달성/미달성 + 해당 발화 인용.
2. 잘한 점 예시: "Can I get a small latte, please?"로 정중하게 주문했어요.
3. 이 레슨에서 중점으로 볼 오류: 명령형·단어만 말하기("Latte."), 어순, "please" 누락(공손도).
4. 교정 항목 예시:
   | 내 원문 | 고친 문장 | 더 자연스러운 표현 | 설명 (한국어 한 줄) |
   |---------|----------|------------------|-------------------|
   | "Small latte give me." | "Give me a small latte, please." | "Can I get a small latte, please?" | 주문은 "Can I get ~?"로 물어보듯 말하면 공손해요 |
   | "Here eat." | "I'll eat here." | "For here, please." | 매장에서 먹을 땐 "For here", 가져갈 땐 "To go" |
   | "Card okay?" | "Is card okay?" | "Can I pay by card?" | 카드 결제는 "pay by card"로 말해요 |
5. 교정 0개일 때 대안 표현: "Could I get that iced instead?" (아이스로 바꿔 주실 수 있어요?)

---

## 3. BEG-TRV-01 공항 체크인

(초급 A1–A2, 여행) — 항공사 카운터에서 여권을 내고, 창가 좌석을 부탁하고, 짐을 부치고, 탑승구를 묻는다. 근거: 20-prd §4.1, 10-research §3 여행. 페르소나 P2.

**목표 표현**: "I'd like to check in, please." / "Here's my passport." / "Can I have a window seat?" / "I have one bag to check." / "Which gate is it?"

**모범 대화 (듣기 단계, REQ-005)**
| # | 화자 | 영어 | 한국어 뜻 |
|---|------|------|----------|
| 1 | Agent | Good morning! Where are you flying today? | 안녕하세요! 오늘 어디로 가세요? |
| 2 | Passenger | Hi. I'm flying to Los Angeles. I'd like to check in, please. | 안녕하세요. 로스앤젤레스에 가요. 체크인하려고요. |
| 3 | Agent | Sure. Can I see your passport, please? | 네. 여권 좀 보여 주시겠어요? |
| 4 | Passenger | Here's my passport. | 여기 여권이요. |
| 5 | Agent | Thank you. Do you have any bags to check? | 감사합니다. 부치실 짐 있으세요? |
| 6 | Passenger | Yes, I have one bag to check. Can I have a window seat? | 네, 부칠 가방이 하나 있어요. 창가 자리로 주실 수 있어요? |
| 7 | Agent | Let me see. Okay, you're in 24A. That's a window seat. | 볼게요. 네, 24A예요. 창가 자리예요. |
| 8 | Passenger | Great, thank you. Which gate is it? | 좋아요, 감사합니다. 탑승구가 어디예요? |

### 3.1 따라 하기 문장 (8)
| # | 문장 | 한국어 뜻 | 포인트 (화면 표시) |
|---|------|----------|------------------|
| 1 | Hi. I'd like to check in, please. | 안녕하세요. 체크인하려고요. | "I'd"는 "아이드"로 짧게. "check in"은 한 덩어리 |
| 2 | I'm flying to Los Angeles. | 로스앤젤레스에 가요. | 도시 이름은 바꿔 말해도 돼요 |
| 3 | Here's my passport. | 여기 여권이요. | 물건을 건넬 때 "Here's ~" |
| 4 | I have one bag to check. | 부칠 가방이 하나 있어요. | 여기서 "check" = 짐을 부치다 |
| 5 | I'll take this small bag on the plane. | 이 작은 가방은 비행기에 들고 탈게요. | 기내에 들고 탈 짐 말하기 |
| 6 | Can I have a window seat? | 창가 자리로 주실 수 있어요? | 복도 자리는 "an aisle seat"("아일") |
| 7 | Which gate is it? | 탑승구가 어디예요? | "Which"에 힘주기 |
| 8 | What time does boarding start? | 탑승은 몇 시에 시작해요? | "does"는 약하게, "boarding"에 힘주기 |

### 3.2 AI 대화 시나리오
| 항목 | 내용 |
|------|------|
| AI 역할 | 항공사 체크인 카운터 직원 **Lisa**. 친절하고 또박또박 말한다. 사실: 로스앤젤레스행 2:30 p.m. 출발, 좌석 24A(창가)가 비어 있음, 탑승구 15번, 탑승 시작 1:50 p.m., 부치는 짐은 1개까지 무료. 질문 순서: 목적지 → 여권 → 부칠 짐 → 좌석 → 탑승권 건넴 |
| 사용자 목표 (화면 표시, 한국어) | 공항 카운터에서 ① 체크인하겠다고 말하고 여권을 건네고 ② 부칠 짐이 몇 개인지 말하고 ③ 창가 자리를 부탁하고 ④ 탑승구(또는 탑승 시간)를 묻고 인사로 마무리하세요. **[내 정보]** 목적지: 로스앤젤레스 / 부칠 가방 1개 |
| 시작 대사 (AI) | "Good morning! Where are you flying today?" |
| 성공 조건 | C1 체크인 의사 또는 목적지를 말하고 여권을 건넴 ("I'd like to check in" / "Here's my passport" / "Here you go") / C2 부칠 짐 개수를 말함 ("I have one bag to check" / "One bag") / C3 창가 자리를 요청 ("Can I have a window seat?" 또는 AI가 "Window or aisle?"라고 물은 뒤 "Window, please.") / C4 탑승구 또는 탑승 시간을 묻고 감사 인사. 판정·최대 턴은 §0 공통 |
| AI 진행 규칙 | 한 턴 1~2문장, 문장당 12단어 이하, 질문 1개. 사용자가 좌석을 말하지 않으면 "Window or aisle seat?". 탑승권을 건넨 뒤 사용자가 질문하지 않으면 "Here's your boarding pass. Any questions?". 숫자는 천천히 한 번 더 말한다("Gate fifteen. One-five."). 실제 여권 정보·이름은 묻지 않고 "Thank you, Ms./Mr. …" 대신 "Thank you."만 쓴다 |

### 3.3 피드백 기준
**따라 하기**: §0 공통 판정. 2번 문장의 도시 이름은 다른 도시를 말해도 일치로 본다 `[가정]`. "I'd"="I would" 동일 취급.

**대화 후 피드백** (초급: 한국어 뜻·설명 기본 표시)
1. 목표 달성: C1~C4 각각 달성/미달성 + 해당 발화 인용.
2. 잘한 점 예시: "Can I have a window seat?"로 원하는 자리를 분명하게 부탁했어요.
3. 이 레슨에서 중점으로 볼 오류: "baggage" 셀 수 없음, 명령형, 동사 누락.
4. 교정 항목 예시:
   | 내 원문 | 고친 문장 | 더 자연스러운 표현 | 설명 (한국어 한 줄) |
   |---------|----------|------------------|-------------------|
   | "I check in." | "I want to check in." | "I'd like to check in, please." | 하고 싶은 일은 "I'd like to ~"가 공손해요 |
   | "I have one baggage." | "I have one bag." | "I have one bag to check." | baggage는 하나, 둘 셀 수 없어요. 개수는 bag으로 말해요 |
   | "Window seat give me." | "A window seat, please." | "Can I have a window seat?" | 부탁은 "Can I have ~?"로 물어보듯 말해요 |
5. 교정 0개일 때 대안 표현: "Is the flight on time?" (비행기 제시간에 출발해요?)

---

## 4. INT-BIZ-01 회의에서 의견 말하기·동의/반대

(중급 B1–B2초, 비즈니스) — 팀 회의에서 두 가지 출시 일정안 중 하나를 고르고 이유를 말한다. 동료 의견에 일부 동의하고 일부 반대한다. 근거: 20-prd §4.1, 10-research §3 비즈니스, §1 M2. 페르소나 P1.

**목표 표현**: "I see your point, but…" / "I'd go with option A, because…" / "That makes sense to me." / "Can I add something here?" / "To be honest, I'm not sure that'll work."

**모범 대화 (듣기 단계, REQ-005)**
| # | 화자 | 영어 | 한국어 뜻 |
|---|------|------|----------|
| 1 | Mike | So we've got two options. Option A is launching in March with just the core features. Option B is waiting until May and launching everything at once. What do you think? | 자, 안이 두 개예요. A안은 3월에 핵심 기능만 넣어 출시하는 거고, B안은 5월까지 기다렸다가 전부 한 번에 출시하는 거예요. 어떻게 생각해요? |
| 2 | Jihoon | I'd go with option A, because we'd get feedback from real users sooner. | 저는 A안이요. 실제 사용자 피드백을 더 빨리 받을 수 있으니까요. |
| 3 | Mike | Hmm, I see where you're coming from, but I'm worried a half-finished app will make a bad first impression. | 음, 무슨 말인지는 알겠는데, 반쯤 완성된 앱이 첫인상을 나쁘게 할까 봐 걱정돼요. |
| 4 | Jihoon | I see your point, but the core features are already working well. To be honest, I'm not sure waiting until May will work. Our competitor is launching in April. | 무슨 말씀인지 알겠지만, 핵심 기능은 이미 잘 돌아가요. 솔직히 5월까지 기다리는 게 괜찮을지 모르겠어요. 경쟁사가 4월에 출시하거든요. |
| 5 | Mike | That's a fair point. Can we at least test the main features really well before March? | 일리 있네요. 그럼 적어도 3월 전에 주요 기능은 제대로 테스트할 수 있을까요? |
| 6 | Jihoon | That makes sense to me. Can I add something here? We could release the other features in monthly updates. | 저도 그게 맞는 것 같아요. 하나 덧붙여도 될까요? 나머지 기능은 매달 업데이트로 내면 될 것 같아요. |
| 7 | Mike | I like that. Let's bring it to the team on Friday. | 좋네요. 금요일에 팀에 이야기해 봐요. |

### 4.1 따라 하기 문장 (8)
| # | 문장 | 한국어 뜻 | 포인트 (화면 표시) |
|---|------|----------|------------------|
| 1 | I'd go with option A, because we'd get user feedback sooner. | 저는 A안이요. 사용자 피드백을 더 빨리 받을 수 있으니까요. | 고를 때 "I'd go with ~", 이유는 "because"로 바로 잇기 |
| 2 | I see your point, but the core features are already working well. | 무슨 말씀인지 알겠지만, 핵심 기능은 이미 잘 돌아가요. | 먼저 인정하고 "but"으로 반대 — "but" 앞에서 살짝 쉬기 |
| 3 | That makes sense to me. | 저도 그게 맞는 것 같아요. | 동의할 때. "sense"에 강세 |
| 4 | Can I add something here? | 하나 덧붙여도 될까요? | 회의에서 끼어들 때 정중하게 |
| 5 | To be honest, I'm not sure that'll work. | 솔직히 그게 될지 잘 모르겠어요. | 부드럽게 반대하기. "that'll"은 "대를"처럼 |
| 6 | Our main competitor is launching in April, so timing really matters. | 주요 경쟁사가 4월에 출시해서 타이밍이 정말 중요해요. | 근거를 "so"로 결론까지 잇기 |
| 7 | I agree with you on the design, but not on the timeline. | 디자인은 동의하지만 일정은 동의하지 않아요. | 일부만 동의 — "agree with you on ~" |
| 8 | What if we release the rest of the features in monthly updates? | 나머지 기능은 매달 업데이트로 내면 어때요? | 절충안 제안 "What if we ~?" 끝을 올리기 |

### 4.2 AI 대화 시나리오
| 항목 | 내용 |
|------|------|
| AI 역할 | 같은 팀 시니어 개발자 **Mike**. 차분하지만 자기 의견이 분명하다. 화상 팀 회의 중이며 다른 팀원도 있지만 대화는 Mike와 둘이 한다. 사실: A안 = 3월 출시(핵심 기능만), B안 = 5월 출시(전체 기능), 경쟁사는 4월 출시 예정이라는 소문. **사용자가 고른 안의 반대편**에 선다 — A를 고르면 품질·첫인상·테스트 시간을, B를 고르면 속도·경쟁사·빠른 피드백을 근거로 든다. 장애물 1개: 사용자의 첫 이유에 한 번 분명하게 반론한다 |
| 사용자 목표 (화면 표시, 한국어) | 팀 회의에서 ① 두 출시안 중 하나를 고르고 이유를 말하고 ② 동료의 반대 의견을 인정하면서도 정중하게 반대하고 ③ 의견을 덧붙이거나 절충안을 내고 ④ 다음 단계에 합의하며 마무리하세요 |
| 시작 대사 (AI) | "Okay, so we've got two options for the launch. Option A is March with just the core features, and option B is May with everything. Which way are you leaning?" |
| 성공 조건 | C1 한 안을 고르고 이유를 이어서 말함 ("I'd go with…, because…" / "I prefer… since…") / C2 상대 의견을 먼저 인정한 뒤 반대 ("I see your point, but…" / "That's true, but…" / "To be honest, I'm not sure…") — "You're wrong" 같은 직설적 반대만 있으면 미달성 / C3 끼어들기·덧붙이기·절충안 중 1개 ("Can I add something?" / "What if we…?" / "We could…") / C4 결론 또는 다음 단계에 합의 ("That makes sense to me" / "Let's…" / "Sounds good"). 판정·최대 턴은 §0 공통. 10턴이 되도록 C4가 없으면 AI가 "So what should we tell the team?"으로 마무리를 유도 |
| AI 진행 규칙 | 한 턴 2~3문장, 40단어 이하, 열린 질문으로 끝낸다. 사용자가 이유 없이 선택만 하면 "Why's that?". 첫 이유에는 반론 1회("I see where you're coming from, but…"). 사용자가 반대만 계속하면 장면 실마리 "Is there any part of my plan you'd keep?". 사용자가 절충안을 내거나 반론을 두 번 주고받으면 Mike는 한발 물러나 "That's a fair point."로 합의 쪽으로 간다. 오류는 턴당 1개만 recast("So you'd go with option A because we'd get feedback faster?") |

### 4.3 피드백 기준
**따라 하기**: §0 공통 판정. "option A"의 "A"는 "a"로 인식돼도 일치로 본다. "that'll"="that will", "we'd"="we would" 동일 취급.

**대화 후 피드백** (중급: 설명 한국어 한 줄 + 더 자연스러운 표현 + 다시 말하기)
1. 목표 달성: C1~C4 각각 달성/미달성 + 해당 발화 인용.
2. 잘한 점 예시: "I see your point, but…"로 상대를 인정하고 나서 반대했어요.
3. 이 레슨에서 중점으로 볼 오류: 이유 문장의 주어·동사 누락("because feedback fast"), "agree with", 직설적 반대(공손도).
4. 교정 항목 예시:
   | 내 원문 | 고친 문장 | 더 자연스러운 표현 | 설명 (한국어 한 줄) |
   |---------|----------|------------------|-------------------|
   | "I think A is better because feedback fast." | "I think option A is better because we'll get feedback faster." | "I'd go with option A, because we'd get feedback sooner." | because 뒤에도 주어+동사가 있는 문장이 와요 |
   | "You are wrong. May is too late." | "I don't agree. May is too late." | "I see your point, but I think May is too late." | 회의에서는 먼저 인정하고 but으로 반대하면 덜 공격적이에요 |
   | "I agree your opinion." | "I agree with your opinion." | "I agree with you on that." | agree 뒤에는 with가 필요해요 |
5. 교정 0개일 때 대안 표현: "I'm on the fence, but I'm leaning toward option A." (아직 고민 중이지만 A안 쪽으로 기울어요)

---

## 5. INT-DAY-01 교환·환불하기

(중급 B1–B2초, 일상) — 옷가게에서 산 셔츠가 맞지 않아 영수증을 보여 주고 교환을 요청한다. 원하는 사이즈가 없어 환불로 바꾼다. 근거: 20-prd §4.1, 10-research §3 일상, §1 M2.

**목표 표현**: "I'd like to return this." / "It doesn't fit." / "Can I exchange it for a different size?" / "I have the receipt right here." / "Could I just get a refund instead?"

**모범 대화 (듣기 단계, REQ-005)**
| # | 화자 | 영어 | 한국어 뜻 |
|---|------|------|----------|
| 1 | Clerk | Hi there! What can I help you with today? | 안녕하세요! 오늘 무엇을 도와드릴까요? |
| 2 | Customer | Hi. I'd like to return this. I bought it last week, but it doesn't fit. | 안녕하세요. 이거 반품하고 싶어요. 지난주에 샀는데 안 맞아서요. |
| 3 | Clerk | Oh, sorry to hear that. Do you have the receipt? | 아, 저런. 영수증 있으세요? |
| 4 | Customer | Yes, I have the receipt right here. Can I exchange it for a different size? | 네, 영수증 여기 있어요. 다른 사이즈로 교환할 수 있을까요? |
| 5 | Clerk | Let me check… I'm sorry, we don't have a large in this color right now. I can order one for you, but it'll take about a week. | 확인해 볼게요… 죄송하지만 지금 이 색은 라지가 없어요. 주문해 드릴 수는 있는데 일주일쯤 걸려요. |
| 6 | Customer | Hmm, I'd rather not wait. Could I just get a refund instead? | 음, 기다리고 싶지는 않아요. 그냥 환불받을 수 있을까요? |
| 7 | Clerk | Sure, no problem. I'll put it back on your card. | 네, 그럼요. 카드로 환불해 드릴게요. |
| 8 | Customer | Great. Thanks for your help. | 좋아요. 도와주셔서 감사해요. |

### 5.1 따라 하기 문장 (8)
| # | 문장 | 한국어 뜻 | 포인트 (화면 표시) |
|---|------|----------|------------------|
| 1 | Hi, I'd like to return this shirt. | 안녕하세요, 이 셔츠 반품하고 싶어요. | 용건부터 — "I'd like to ~" |
| 2 | I bought it last week, but it doesn't fit. | 지난주에 샀는데 안 맞아요. | 사이즈가 안 맞을 땐 "doesn't fit" |
| 3 | It's a little too tight around the shoulders. | 어깨 쪽이 좀 너무 껴요. | 구체적인 이유. "too tight"에 강세 |
| 4 | I have the receipt right here. | 영수증 여기 있어요. | "right here" — 바로 여기 |
| 5 | Can I exchange it for a different size? | 다른 사이즈로 교환할 수 있을까요? | "exchange A for B" |
| 6 | Do you have this in a large? | 이거 라지 있어요? | 사이즈·색을 물을 때 "in a large", "in blue" |
| 7 | I'd rather not wait. Could I just get a refund instead? | 기다리고 싶지는 않아요. 그냥 환불받을 수 있을까요? | "I'd rather not ~" 부드럽게 거절, "instead" 끝에 |
| 8 | Will the refund go back on my card? | 환불은 카드로 들어오나요? | 환불 방법 확인 |

### 5.2 AI 대화 시나리오
| 항목 | 내용 |
|------|------|
| AI 역할 | 의류 매장 고객 서비스 카운터 직원 **Rachel**. 친절하고 규정을 잘 안다. 사실: 셔츠(navy, medium, $39.99, 6일 전 구매), 반품 규정 = 영수증 있으면 30일 안에 교환·환불 가능, 카드 결제는 같은 카드로 환불(3~5 영업일). 장애물 1개: **navy 라지 재고 없음** — 대안으로 ① 온라인 주문(약 1주) ② white 라지로 교환을 제안한다. 환불은 사용자가 요청하면 바로 해 준다 |
| 사용자 목표 (화면 표시, 한국어) | 옷가게에서 ① 셔츠를 반품하려는 이유를 설명하고 ② 영수증이 있다고 말하고 ③ 다른 사이즈로 교환을 요청하고 ④ 원하는 사이즈가 없으면 환불을 요청해 마무리하세요. **[내 정보]** 지난주에 산 남색 셔츠, 미디엄, 카드 결제 — 라지가 필요해요 |
| 시작 대사 (AI) | "Hi there! What can I help you with today?" |
| 성공 조건 | C1 반품·교환 의사 + 구체적인 이유 ("It doesn't fit" / "It's too small" / "too tight") / C2 영수증 언급 (AI가 물은 뒤 "Yes, here it is."라고 답해도 인정) / C3 교환을 요청 형태로 말함 ("Can I exchange it for…?" / "Do you have this in…?" / "Could I get a large?") / C4 재고 없음을 들은 뒤 환불을 요청 형태로 말하거나("Could I just get a refund instead?") 대안 하나를 골라 조건을 확인하고 감사 인사. 판정·최대 턴은 §0 공통. 10턴이 되도록 C4가 없으면 AI가 "So, how would you like to handle this?"로 마무리를 유도 |
| AI 진행 규칙 | 한 턴 2~3문장, 40단어 이하. 이유를 말하지 않으면 "Was there something wrong with it?". 사용자가 영수증을 먼저 말하지 않으면 AI가 묻는다. 교환 요청에는 재고 없음 + 대안 ① 을 먼저 말하고, 사용자가 망설이면 대안 ② 를 말한다. AI가 먼저 환불을 제안하지 않는다(원칙 3). 사용자가 대안을 수락하면 그대로 처리하고 마무리한다. 오류는 턴당 1개만 recast("So it doesn't fit? Let's see what we can do.") |

### 5.3 피드백 기준
**따라 하기**: §0 공통 판정. "large"/"a large", "this shirt"/"this" 차이는 단어 차이로 그대로 계산한다(포인트 표현이므로).

**대화 후 피드백** (중급: 설명 한국어 한 줄 + 더 자연스러운 표현 + 다시 말하기)
1. 목표 달성: C1~C4 각각 달성/미달성 + 해당 발화 인용.
2. 잘한 점 예시: "Could I just get a refund instead?"로 계획을 바꾸면서도 정중하게 요청했어요.
3. 이 레슨에서 중점으로 볼 오류: "fit" 동사 형태, "refund" 앞 관사, 너무 직설적인 요구.
4. 교정 항목 예시:
   | 내 원문 | 고친 문장 | 더 자연스러운 표현 | 설명 (한국어 한 줄) |
   |---------|----------|------------------|-------------------|
   | "It's not fit me." | "It doesn't fit me." | "It doesn't fit. It's a little too tight." | fit은 동사라서 부정은 doesn't fit |
   | "I want refund." | "I want a refund." | "Could I just get a refund instead?" | refund 앞에 a, 매장 직원에게는 요청형이 더 부드러워요 |
   | "Change bigger size." | "I want to change it to a bigger size." | "Can I exchange it for a larger size?" | 옷 교환은 "exchange it for ~"를 써요 |
5. 교정 0개일 때 대안 표현: "Would it be possible to get store credit instead?" (대신 매장 적립금으로 받을 수 있을까요?)

---

## 6. ADV-BIZ-01 가격·조건 협상

(고급 B2후–C1, 비즈니스) — 공급업체 견적이 예산보다 15% 높다. 장기 계약을 조건으로 가격 조정을 협상하고 결론을 미룬다. 근거: 20-prd §4.1, 10-research §3 비즈니스, §1 M2.

**목표 표현**: "That's a bit higher than we'd budgeted for." / "Is there any flexibility on the price?" / "If we commit to a two-year contract, could you…?" / "Let me run this by my team." / "I think we can meet you halfway."

**모범 대화 (듣기 단계, REQ-005)**
| # | 화자 | 영어 | 한국어 뜻 |
|---|------|------|----------|
| 1 | Karen | Thanks for getting back to me. Have you had a chance to look over the proposal? | 다시 연락 주셔서 감사해요. 제안서 검토해 보셨어요? |
| 2 | Buyer | I have, thanks. To be honest, it's a bit higher than we'd budgeted for — about fifteen percent over. Is there any flexibility on the price? | 네, 봤어요. 솔직히 저희가 잡은 예산보다 좀 높아요 — 15% 정도 초과예요. 가격 조정 여지가 있을까요? |
| 3 | Karen | I hear you. That price already includes our volume discount, so there isn't a lot of room. If you were open to a three-year term, though, I might be able to do something. | 무슨 말씀인지 알아요. 그 가격에 이미 대량 할인이 들어가 있어서 여유가 많진 않아요. 다만 3년 계약을 고려하신다면 뭔가 해 드릴 수 있을지도 몰라요. |
| 4 | Buyer | Three years is a big commitment for us. If we commit to a two-year contract, could you bring it down to fifty thousand? | 3년은 저희에겐 부담이 커요. 2년 계약을 약속하면 5만 달러로 낮춰 주실 수 있을까요? |
| 5 | Karen | Fifty is a stretch. I could probably get you to fifty-four. | 5만은 무리예요. 5만 4천 정도까지는 맞춰 드릴 수 있을 것 같아요. |
| 6 | Buyer | I think we can meet you halfway at fifty-two. Let me run this by my team, and I'll get back to you by Friday. | 중간인 5만 2천에서 맞출 수 있을 것 같아요. 팀과 검토해 보고 금요일까지 답을 드릴게요. |
| 7 | Karen | That's fair. I'll see what I can do on my end, too. | 좋아요. 저도 제 쪽에서 방법을 알아볼게요. |

### 6.1 따라 하기 문장 (8)
| # | 문장 | 한국어 뜻 | 포인트 (화면 표시) |
|---|------|----------|------------------|
| 1 | To be honest, it's a bit higher than we'd budgeted for. | 솔직히 저희가 잡은 예산보다 좀 높아요. | "too expensive" 대신 쓰는 완곡한 표현. "we'd budgeted"는 과거완료 |
| 2 | Is there any flexibility on the price, or is that your best offer? | 가격 조정 여지가 있을까요, 아니면 그게 최선의 제안인가요? | 두 선택지를 묻는 억양: 앞은 올리고 끝은 내리기 |
| 3 | If we commit to a two-year contract, could you bring the price down? | 2년 계약을 약속하면 가격을 낮춰 주실 수 있을까요? | 조건부 제안 "If we ~, could you ~?" |
| 4 | Three years is a big commitment for us at this stage. | 지금 단계에서 3년은 저희에게 큰 부담이에요. | 상대 조건을 부드럽게 거절 |
| 5 | I think we can meet you halfway at fifty-two thousand. | 5만 2천에서 중간으로 맞출 수 있을 것 같아요. | "meet you halfway" — 서로 양보해 중간에서 만나다 |
| 6 | What if we paid the full year upfront — would that change anything? | 1년 치를 선불로 내면 달라지는 게 있을까요? | 가정의 제안 "What if we + 과거형" |
| 7 | I'm not in a position to sign off on that today. | 오늘 그걸 최종 승인할 수 있는 입장이 아니에요. | 결정 압박을 정중하게 피하기 |
| 8 | Let me run this by my team, and I'll get back to you by Friday. | 팀과 검토해 보고 금요일까지 답을 드릴게요. | "run A by B" — B에게 A를 확인받다 |

### 6.2 AI 대화 시나리오
| 항목 | 내용 |
|------|------|
| AI 역할 | 업무용 소프트웨어 공급업체의 영업 담당 **Karen Lee** (account manager). 노련하고 프로페셔널하며, 친절하지만 쉽게 양보하지 않는다. 화상 통화. 사실: 견적 = 200명 라이선스 1년 계약 연 $57,500. Karen의 내부 한도: 1년 계약 $56,000까지, 2년 계약 $53,000~54,000, 3년 계약 + 1년 치 선불이면 $50,000. 장애물 3개: (a) 첫 가격 조정 요청에 "이미 대량 할인 포함"이라고 한 번 반박 (b) 큰 할인은 3년 계약 조건으로만 제시 (c) 막바지에 "이 가격은 이달 말까지만 유효하니 오늘 확정하자"고 압박 |
| 사용자 목표 (화면 표시, 한국어) | 공급업체 영업 담당과 통화하며 ① 견적이 예산보다 높다는 점을 정중하게 말하고 ② 계약 기간을 조건으로 가격 조정을 제안하고 ③ 상대의 3년 조건·금액에 절충안으로 답하고 ④ 오늘 바로 결정하지 말고 팀과 검토한 뒤 답하겠다고 마무리하세요. **[내 정보]** 구매 담당 / 예산 연 $50,000 / 계약은 최대 2년까지 가능 / 오늘 최종 결정 권한 없음 |
| 시작 대사 (AI) | "Thanks for taking the time to go over the proposal. I know your team's been comparing a few vendors, so I'm curious — what are your initial thoughts?" |
| 성공 조건 | C1 예산 초과를 완곡하게 말함 ("a bit higher than we'd budgeted for" / "more than we were expecting" / "a little out of our range") — "too expensive"만 있으면 미달성 / C2 조건부 제안 ("If we commit to…, could you…?" / "Would you be able to… if we…?") / C3 상대 제안(3년 조건 또는 금액)에 구체적인 반대 수치·절충안 제시 ("meet you halfway" / "How about…?" / "What if we…?") / C4 결정 보류 + 다음 단계·기한 ("Let me run this by my team" / "I'll get back to you by…" / "I'm not in a position to sign off today"). 판정·최대 턴은 §0 공통. 사용자가 압박 (c)에 바로 수락하면 대화는 수락으로 끝내고 C4는 미달성으로 기록 |
| AI 진행 규칙 | 한 턴 60단어 이하, 자연스러운 비즈니스 구어(관용 표현 허용: "a stretch", "I hear you", "on my end"). 사용자가 금액 없이 "더 싸게"만 말하면 "What number did you have in mind?". 사용자가 $50,000을 고집하면 "The only way I can get to fifty is a three-year term, paid upfront." 사용자가 절충 금액을 내면 "Let me see what I can do"로 받은 뒤 장애물 (c)를 낸다. 한도 아래 금액은 끝까지 수락하지 않는다. recast는 드물게, 격식(register)이 어긋난 표현 위주로 자기 말에 섞는다 |

### 6.3 피드백 기준
**따라 하기**: §0 공통 판정. "fifty-two thousand"="52,000"="52K", "two-year"="2-year" 동일 취급. "we'd"="we had" 동일 취급.

**대화 후 피드백** (고급: 설명은 영어 한 줄 + "원어민이 더 자주 쓰는 표현"과 뉘앙스, 한국어는 "한국어로 설명"을 누를 때만)
1. 목표 달성: C1~C4 각각 달성/미달성 + 해당 발화 인용.
2. 잘한 점 예시: "Let me run this by my team"으로 압박을 받으면서도 결정을 정중하게 미뤘어요.
3. 이 레슨에서 중점으로 볼 오류: 직설적 가격 표현(register), if절 시제, "discount"·"price"와 어울리는 동사.
4. 교정 항목 예시:
   | 내 원문 | 고친 문장 | 더 자연스러운 표현 | 설명 (영어 한 줄 / 한국어는 펼치기) |
   |---------|----------|------------------|-------------------|
   | "Your price is too expensive." | "Your price is too high." | "That's a bit higher than we'd budgeted for." | Prices are "high," not "expensive"; the hedge keeps the tone cooperative. / 가격은 high, expensive는 물건에 써요. 완곡하게 말하면 협상 분위기가 유지돼요 |
   | "If we will sign two years, can you discount?" | "If we sign for two years, can you give us a discount?" | "If we commit to a two-year term, is there any flexibility on the price?" | Use the present tense after "if"; "discount" works best as a noun here. / if절에는 현재형, discount는 명사로 써요 |
   | "I will decide later." | "I'll decide later." | "Let me run this by my team and get back to you." | Sounds less like a brush-off and signals a clear next step. / 거절처럼 들리지 않고 다음 단계를 보여 줘요 |
5. 교정 0개일 때 대안 표현: "If you can sharpen your pencil a bit, I think we've got a deal." (가격을 조금만 더 맞춰 주시면 계약할 수 있을 것 같아요)

---

## 7. ADV-DAY-01 영화·취미 의견 나누기

(고급 B2후–C1, 일상) — 친구가 극찬한 영화를 봤지만 기대에 못 미쳤다. 좋았던 점과 아쉬운 점을 들어 의견을 나누고 정중히 반대한다. 근거: 20-prd §4.1, 10-research §3 일상.

**목표 표현**: "It wasn't really my cup of tea." / "I get why people love it, but…" / "What really stood out to me was…" / "It's worth watching just for the ending." / "I'd have to disagree with you there."

**모범 대화 (듣기 단계, REQ-005)**
| # | 화자 | 영어 | 한국어 뜻 |
|---|------|------|----------|
| 1 | Alex | So? You finally saw *Silent Harbor*! Wasn't it amazing? | 그래서? 드디어 〈사일런트 하버〉 봤구나! 대단하지 않았어? |
| 2 | User | Honestly, it wasn't really my cup of tea. I get why people love it, but the middle really dragged for me. | 솔직히 내 취향은 아니었어. 사람들이 왜 좋아하는지는 알겠는데, 중간이 너무 늘어지더라. |
| 3 | Alex | Really? I thought the slow pace was the whole point. It builds so much tension. | 정말? 난 느린 전개가 핵심이라고 생각했는데. 긴장감이 엄청 쌓이잖아. |
| 4 | User | I can see that. What really stood out to me was the cinematography — some of those shots were stunning. But I saw the twist coming a mile away. | 그건 인정. 나한테 제일 인상적이었던 건 촬영이야 — 몇몇 장면은 정말 멋있었어. 근데 반전은 훨씬 전부터 보이더라. |
| 5 | Alex | Come on, nobody sees that twist coming! | 에이, 그 반전은 아무도 예상 못 해! |
| 6 | User | I'd have to disagree with you there. They pretty much gave it away in the opening scene. That said, it's worth watching just for the ending. | 그건 동의 못 하겠어. 첫 장면에서 거의 다 알려 줬잖아. 그래도 결말 하나만으로도 볼 가치는 있어. |
| 7 | Alex | Okay, fair enough. I guess we'll have to agree to disagree. | 그래, 인정. 서로 생각이 다른 걸로 하자. |

### 7.1 따라 하기 문장 (8)
| # | 문장 | 한국어 뜻 | 포인트 (화면 표시) |
|---|------|----------|------------------|
| 1 | Honestly, it wasn't really my cup of tea. | 솔직히 내 취향은 아니었어. | "not my cup of tea" — 부드럽게 별로라고 말하기 |
| 2 | I get why people love it, but the middle really dragged for me. | 사람들이 왜 좋아하는지는 알겠는데, 중간이 너무 늘어졌어. | "drag" = 지루하게 늘어지다. "but" 앞에서 쉬기 |
| 3 | What really stood out to me was the cinematography. | 나한테 제일 인상적이었던 건 촬영이었어. | "What ~ was …" 강조 구문. "stood out"에 강세 |
| 4 | I saw the twist coming a mile away. | 반전이 훨씬 전부터 보였어. | "see ~ coming a mile away" — 뻔히 예상되다 |
| 5 | I'd have to disagree with you there. | 그건 동의 못 하겠어. | 정중한 반대. "there" = 그 점에 대해서는 |
| 6 | They pretty much gave it away in the opening scene. | 첫 장면에서 거의 다 알려 줬잖아. | "give it away" = (비밀·결말을) 누설하다, "pretty much" = 거의 |
| 7 | That said, it's worth watching just for the ending. | 그래도 결말 하나만으로도 볼 가치는 있어. | "That said," 로 앞 말을 누그러뜨리기 |
| 8 | I guess we'll have to agree to disagree. | 서로 생각이 다른 걸로 하자. | 논쟁을 기분 좋게 끝내는 말 |

### 7.2 AI 대화 시나리오
| 항목 | 내용 |
|------|------|
| AI 역할 | 사용자의 친한 친구 **Alex**. 영화광이고 말이 빠르고 열정적이다. 카페에서 마주 앉아 이야기하는 상황. 사실: *Silent Harbor* = 가상의 미스터리 스릴러, 2시간 40분, 바닷가 마을 실종 사건, 마지막 15분에 반전, 촬영이 아름답다는 평. Alex는 "올해 최고의 영화"라고 생각한다. 장애물 2개 이상: (a) 사용자의 비판마다 이유를 들어 한 번씩 반박 (b) "그럼 너라면 뭘 바꿨겠어?"처럼 구체적인 설명을 요구 (c) 사용자가 칭찬만 하면 진짜 생각을 캐묻는다 |
| 사용자 목표 (화면 표시, 한국어) | 친구가 극찬한 영화에 대해 ① 기대에 못 미쳤다는 의견을 부드럽게 말하고 ② 좋았던 점과 아쉬운 점을 이유와 함께 하나 이상씩 말하고 ③ 친구의 반박에 정중하게 반대하고 ④ 사이가 상하지 않게 대화를 마무리하세요. **[내 정보]** 내 생각(바꿔도 돼요): 촬영은 멋졌지만, 너무 길고 중간이 지루했고 반전이 뻔했다. 결말은 좋았다 |
| 시작 대사 (AI) | "Okay, you finally watched *Silent Harbor*, right? Tell me everything — I've been dying to talk about it with someone who's actually seen it!" |
| 성공 조건 | C1 부정적 의견을 완곡하게 말함 ("not really my cup of tea" / "didn't quite live up to the hype" / "It was okay, but…") / C2 좋았던 점 1개 + 아쉬운 점 1개를 각각 이유·예시와 함께 말함 / C3 Alex의 반박에 정중하게 반대 ("I'd have to disagree…" / "I see what you mean, but…" / "I'm not so sure about that") — 상대를 깎아내리는 말만 있으면 미달성 / C4 우호적으로 정리 ("agree to disagree" / "it's worth watching for…" / 다음 영화 약속 등). 판정·최대 턴은 §0 공통. 10턴이 되도록 C4가 없으면 AI가 "Okay, I still think it's a masterpiece, but I'll let you have this one."으로 마무리를 유도 |
| AI 진행 규칙 | 한 턴 60단어 이하, 친구 사이 구어(축약·관용 표현: "Come on", "No way", "fair enough"). 사용자가 "It was good"처럼 모호하게 말하면 "You don't sound that convinced. What did you actually think?". 비판만 계속하면 "Was there anything you actually liked about it?". 각 비판에는 한 번만 반박하고, 사용자가 이유를 들어 다시 반대하면 "Okay, that's fair."로 일부 인정한다. 영화의 사실(길이·반전 위치)은 위 설정을 벗어나 지어내지 않는다 |

### 7.3 피드백 기준
**따라 하기**: §0 공통 판정. "I'd"="I would", "we'll"="we will" 동일 취급.

**대화 후 피드백** (고급: 설명은 영어 한 줄 + 뉘앙스, 한국어는 펼치기)
1. 목표 달성: C1~C4 각각 달성/미달성 + 해당 발화 인용.
2. 잘한 점 예시: "What really stood out to me was…"로 좋았던 점을 구체적으로 짚었어요.
3. 이 레슨에서 중점으로 볼 오류: 감정 형용사(-ed/-ing), 이유 연결의 주어·동사, 반대 표현의 공손도.
4. 교정 항목 예시:
   | 내 원문 | 고친 문장 | 더 자연스러운 표현 | 설명 (영어 한 줄 / 한국어는 펼치기) |
   |---------|----------|------------------|-------------------|
   | "It was not my style movie." | "It wasn't my kind of movie." | "It wasn't really my cup of tea." | "My style movie" isn't idiomatic; "my kind of movie" or the idiom sounds natural. / "my style movie"는 어색해요. "my kind of movie"나 관용 표현을 써요 |
   | "I was boring because too long." | "I was bored because it was too long." | "It really dragged — it could've been half an hour shorter." | "Boring" describes the movie; "bored" describes you. / 지루하게 만드는 건 boring, 지루함을 느끼는 건 bored |
   | "You are wrong. The twist was easy." | "I don't agree. The twist was predictable." | "I'd have to disagree — I thought the twist was pretty predictable." | Softening keeps it friendly; "predictable" is the natural word for a twist. / 친구끼리도 완곡하게 말하면 덜 공격적이에요. 반전엔 predictable |
5. 교정 0개일 때 대안 표현: "It didn't quite live up to the hype for me." (나한테는 기대만큼은 아니었어)

---

## 8. ADV-TRV-01 분실물 신고

(고급 B2후–C1, 여행) — 기차에 노트북이 든 가방을 두고 내렸다. 역 분실물 센터에서 가방을 자세히 묘사하고 찾는 절차와 보험용 서류를 묻는다. 근거: 20-prd §4.1, 10-research §3 여행, §1 M2.

**목표 표현**: "I think I left my bag on the train." / "It's a black backpack with a laptop inside." / "Who should I contact about this?" / "Is there any way to track it down?" / "I'll need a police report for my insurance."

**모범 대화 (듣기 단계, REQ-005)**
| # | 화자 | 영어 | 한국어 뜻 |
|---|------|------|----------|
| 1 | Clerk | Lost and found. What can I do for you? | 분실물 센터입니다. 무엇을 도와드릴까요? |
| 2 | Traveler | Hi. I think I left my bag on the train. I came in on the 10:40 from Washington, and I was in the third car. | 안녕하세요. 기차에 가방을 두고 내린 것 같아요. 10시 40분 워싱턴발 기차로 왔고, 세 번째 칸에 있었어요. |
| 3 | Clerk | Okay. Can you describe the bag for me? | 알겠습니다. 가방 생김새를 말씀해 주시겠어요? |
| 4 | Traveler | Sure. It's a black backpack with a laptop inside. There's a small Korean flag patch on the front pocket. | 네. 노트북이 들어 있는 검은 백팩이에요. 앞주머니에 작은 태극기 패치가 붙어 있어요. |
| 5 | Clerk | Nothing like that has been turned in yet. Items from that train usually take a few hours to make it here. | 아직 그런 물건은 들어온 게 없어요. 그 기차에서 나온 물건은 보통 여기까지 오는 데 몇 시간 걸려요. |
| 6 | Traveler | I see. Is there any way to track it down sooner? | 그렇군요. 더 빨리 찾을 방법은 없을까요? |
| 7 | Clerk | The train's already headed back out, but I can file a claim and ask the crew to check. | 기차는 이미 다시 출발했지만, 분실 신고를 접수하고 승무원에게 확인을 요청할 수 있어요. |
| 8 | Traveler | That'd be great. Also, I'll need a police report for my insurance. Who should I contact about this? | 그래 주시면 좋겠어요. 그리고 보험 때문에 경찰 신고서가 필요한데, 이건 어디에 연락해야 하나요? |

### 8.1 따라 하기 문장 (8)
| # | 문장 | 한국어 뜻 | 포인트 (화면 표시) |
|---|------|----------|------------------|
| 1 | I think I left my bag on the train this morning. | 오늘 아침 기차에 가방을 두고 내린 것 같아요. | 두고 온 곳을 알면 "lost"보다 "left". 기차 안은 "on the train" |
| 2 | I came in on the 10:40 from Washington, and I was sitting in the third car. | 10시 40분 워싱턴발 기차로 왔고, 세 번째 칸에 앉아 있었어요. | 시간은 "ten forty". 정보를 "and"로 한 번에 |
| 3 | It's a black backpack with a laptop inside. | 노트북이 들어 있는 검은 백팩이에요. | 색 → 종류 → 내용물 순서로 묘사 |
| 4 | There's a small patch on the front pocket, so it should be easy to spot. | 앞주머니에 작은 패치가 있어서 쉽게 눈에 띌 거예요. | "easy to spot" = 알아보기 쉽다 |
| 5 | Is there any way to track it down before the end of the day? | 오늘 안에 찾을 방법이 있을까요? | "track down" = 수소문해 찾아내다 |
| 6 | Who should I contact about this if it doesn't turn up? | 가방이 안 나오면 누구에게 연락해야 하나요? | "turn up" = (잃어버린 물건이) 나타나다 |
| 7 | I'll need a police report for my insurance claim. | 보험 청구에 경찰 신고서가 필요해요. | "insurance claim" — 보험 청구 |
| 8 | Could you give me a reference number so I can follow up? | 나중에 확인할 수 있게 접수 번호를 주시겠어요? | "follow up" = 후속 확인하다. "so"로 목적 잇기 |

### 8.2 AI 대화 시나리오
| 항목 | 내용 |
|------|------|
| AI 역할 | 대도시 중앙역 분실물 센터 직원 **Daniel**. 정중하지만 바쁘고 절차를 중시한다. 사실: 사용자가 말한 기차의 물건은 아직 접수되지 않음(보통 몇 시간 뒤 도착), 그 기차는 이미 회차 운행 중이라 승무원에게 확인 요청 가능, 분실 신고(claim)를 접수하면 참조번호 **LF-4827**을 주고 온라인으로 진행 상황 확인 가능, 물건을 돌려받을 때는 신분증 + 노트북 로그인으로 소유 확인. 경찰 신고서는 센터에서 발급하지 않고 역 안 교통경찰(Transit Police) 사무실이나 온라인 신고로 받아야 한다. 장애물 3개: (a) 아직 접수 없음 (b) 묘사가 모호하면 더 구체적인 특징을 요구 (c) 경찰 신고서는 여기서 못 준다 |
| 사용자 목표 (화면 표시, 한국어) | 역 분실물 센터에서 ① 언제, 어느 기차에 무엇을 두고 내렸는지 설명하고 ② 내 가방을 구별할 수 있게 자세히 묘사하고 ③ 가방을 찾는 절차를 묻고 ④ 보험용 경찰 신고서를 어디서 받는지 확인하고 다음 단계(접수 번호 등)를 정리하세요. **[내 정보]** 오늘 10:40 워싱턴발 기차, 세 번째 칸 선반 / 검은 백팩: 은색 노트북, 충전기, 파란 물병, 앞주머니에 작은 태극기 패치 / 보험 청구에 경찰 신고서 필요 |
| 시작 대사 (AI) | "Hi there, lost and found. Sorry about the wait — it's been one of those days. What can I do for you?" |
| 성공 조건 | C1 분실 사실 + 기차 정보 2개 이상 (시간·출발지·칸 중) / C2 가방을 구별할 특징 2개 이상 (색·종류 외에 패치·내용물·브랜드 등) / C3 찾는 절차·연락 방법을 질문 ("Is there any way to track it down?" / "Who should I contact…?" / "How will I know if it turns up?") / C4 경찰 신고서를 요청하거나 받을 곳을 묻고 + 다음 단계(참조번호·확인 방법·장소)를 확인한 뒤 감사 인사. 판정·최대 턴은 §0 공통. 10턴이 되도록 C4가 없으면 AI가 "Is there anything else you need for your records?"로 마무리를 유도 |
| AI 진행 규칙 | 한 턴 60단어 이하, 정중한 서비스 구어. 첫 묘사가 "a black bag" 수준이면 "We get dozens of black backpacks a day. Anything that would set yours apart?". 기차 정보를 하나만 말하면 "Do you remember which car you were in?". 사용자가 경찰 신고서를 요청하면 장애물 (c) — 교통경찰 사무실 위치("down the hall, past Gate 12")를 알려 준다. **사용자의 실명·전화번호·주소를 묻지 않는다**(원칙 7) — 연락은 참조번호로 온라인 확인하는 방식으로 안내한다. 사용자가 먼저 개인정보를 말해도 되풀이하지 않는다 |

### 8.3 피드백 기준
**따라 하기**: §0 공통 판정. "10:40"="ten forty", "third"="3rd" 동일 취급.

**대화 후 피드백** (고급: 설명은 영어 한 줄 + 뉘앙스, 한국어는 펼치기)
1. 목표 달성: C1~C4 각각 달성/미달성 + 해당 발화 인용.
2. 잘한 점 예시: "It's a black backpack with a laptop inside."처럼 색·종류·내용물 순서로 분명하게 묘사했어요.
3. 이 레슨에서 중점으로 볼 오류: lost/left 구분, 교통수단 전치사(on the train), 요청의 격식.
4. 교정 항목 예시:
   | 내 원문 | 고친 문장 | 더 자연스러운 표현 | 설명 (영어 한 줄 / 한국어는 펼치기) |
   |---------|----------|------------------|-------------------|
   | "I lost my bag in train." | "I lost my bag on the train." | "I think I left my bag on the train." | Use "left" when you know where it is, and "on" for trains and buses. / 두고 온 곳을 알면 left, 기차·버스는 on |
   | "Can you find it for me fast?" | "Can you find it for me quickly?" | "Is there any way to track it down sooner?" | Asking about options sounds less demanding than an order. / 방법을 묻는 말이 재촉하는 말보다 정중해요 |
   | "I need police paper for insurance." | "I need a police report for my insurance." | "I'll need a police report for my insurance claim." | The document is a "police report"; "I'll need" sounds more natural when planning ahead. / 서류 이름은 police report, 앞으로 필요할 땐 I'll need |
5. 교정 0개일 때 대안 표현: "If it turns up, what's the best way to arrange a pickup?" (가방이 나오면 찾으러 오는 건 어떻게 하면 될까요?)

---

## 9. 자기 점검표

| 레슨 | 따라 하기 8문장 | 목표 표현 5개 반영 (따라 하기 문장 #) | 모범 대화 줄 수 (4~8) | 성공 조건 C1~C4 + 판정 | 시작 대사 레벨 규칙 | 레벨 적합성 확인 |
|------|---------------|-----------------------------|-----------------|---------------------|-----------------|----------------|
| BEG-BIZ-01 | ✅ 8 | ✅ #2, 3, 4, 5, 8 | ✅ 7 | ✅ | ✅ 2문장, 1·5단어, 질문 1개 | ✅ 문장 4~6단어, 현재 시제. ⚠ "marketing team", "mobile app", "project manager"는 Oxford 3000 밖 직무 단어(장면 필수어로 허용) |
| BEG-DAY-01 | ✅ 8 | ✅ #1, 3, 5, 6, 7 | ✅ 8 | ✅ | ✅ 2문장, 2·5단어, 질문 1개 | ✅ 문장 2~8단어, 장애물 없음. ⚠ "latte", "muffin", "iced"는 메뉴 고유 단어 |
| BEG-TRV-01 | ✅ 8 | ✅ #1, 3, 4, 6, 7 | ✅ 8 | ✅ | ✅ 2문장, 2·5단어, 질문 1개 | ✅ 문장 4~8단어. ⚠ "boarding", "aisle"(#6 포인트)은 A2 경계 이상일 수 있음 — 공항 필수어로 허용 |
| INT-BIZ-01 | ✅ 8 | ✅ #1, 2, 3, 4, 5 | ✅ 7 | ✅ | ✅ 3문장, 30단어, 열린 질문 | ✅ 문장 5~12단어, 장애물 1개(반론 1회). ⚠ 모범 대화 1행(약 30단어)·4행이 중급치고 긴 편 |
| INT-DAY-01 | ✅ 8 | ✅ #1, 2, 4, 5, 7 | ✅ 8 | ✅ | ✅ 2문장, 8단어 | ✅ 문장 6~10단어, 장애물 1개(재고 없음) |
| ADV-BIZ-01 | ✅ 8 | ✅ #1, 2, 3, 5, 8 | ✅ 7 | ✅ | ✅ 26단어 | ✅ 문장 10~14단어, 장애물 3개, 관용 표현(meet halfway, run by, sign off on) |
| ADV-DAY-01 | ✅ 8 | ✅ #1, 2, 3, 5, 7 | ✅ 7 | ✅ | ✅ 23단어 | ✅ 문장 7~13단어, 장애물 2~3개, 관용 표현(cup of tea, a mile away, give away, agree to disagree) |
| ADV-TRV-01 | ✅ 8 | ✅ #1, 3, 5, 6, 7 | ✅ 8 | ✅ | ✅ 21단어 | ✅ 문장 8~16단어, 장애물 3개, 구동사(track down, turn up, follow up) |

**레벨 적합성에서 확인이 필요한 부분 `[가정]`**
1. 초급 3개 레슨의 장면 필수어(직무·메뉴·공항 단어)는 Oxford 3000 A1–A2 목록과 단어 하나하나 대조하지 않았다. 필수 명사는 허용으로 보았다.
2. 초급 따라 하기의 판정을 한 단어 차이로 가르는 짧은 문장("Hot, please." 2단어)은 단어 하나만 틀려도 50%가 되어 "다시 해 보기"가 된다. 짧은 문장의 임계값은 실기기 테스트 때 확인한다(20-prd §5.3 임계값 `[가정]`과 같은 대상).
3. 초급 시나리오에서 AI가 선택지("Window or aisle seat?", "Cash or card?")를 준 뒤 나온 짧은 대답도 성공 조건으로 인정했다(20-prd §6 초급 "선택지 제시"에 맞춤). 너무 쉬우면 선택지 없이 한 번 더 기다리는 규칙으로 바꿀 수 있다.
4. 시나리오에 필요한 고정 정보를 사용자 목표 문구 안의 [내 정보] 줄로 넣었다(별도 화면 필드 없음). 20-prd §5 샘플에는 없던 방식이므로, 화면 표시 방식은 architect·developer가 정한다.
