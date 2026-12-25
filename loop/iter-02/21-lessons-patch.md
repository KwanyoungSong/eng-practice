---
doc_id: iter-02/21-lessons-patch
stage: prd
iteration: 02
author_agent: planner
inputs: [iter-02/30-design, iter-01/21-lessons, iter-01/20-prd, loop/BACKLOG]
status: ready
next_agent: developer
issues_closed: []
issues_opened: []
updated: 2026-12-25
---

# 21. MVP 레슨 콘텐츠 패치 (iter-02)

> `loop/iter-01/21-lessons.md`와 `loop/iter-01/20-prd.md` §4.1·§5 위에 덮어쓰는 내용만 적는다. 여기 없는 내용은 iter-01 원문이 그대로 유효하다.
> 형식: `loop/iter-02/30-design.md` §5.5. A~D절의 제목과 표는 `app/scripts/lesson-md.ts`가 읽으므로 형태를 바꾸지 않는다.
> 대상: ISS-007(A), ISS-004(B), ISS-017(C), ISS-003(D). JSON 반영은 TASK-060에서 하므로 ISS 상태는 바꾸지 않았다.

## A. 목표 표현 한국어 뜻

레슨 9개 × 5개 = 45행. 따라 하기 문장과 같은 표현은 그 문장의 한국어 뜻과 맞췄다. "…"로 끝나는 표현은 뜻에도 "…"를 남겼다.

| 레슨 ID | # | 영어 | 한국어 뜻 |
|---------|---|------|----------|
| BEG-BIZ-01 | 1 | Nice to meet you. | 만나서 반가워요. |
| BEG-BIZ-01 | 2 | I'm Jihoon from the marketing team. | 마케팅팀 지훈이에요. |
| BEG-BIZ-01 | 3 | I work on our mobile app. | 저희 모바일 앱 일을 해요. |
| BEG-BIZ-01 | 4 | How's your day going? | 오늘 하루 어떠세요? |
| BEG-BIZ-01 | 5 | Thanks for joining today. | 오늘 참석해 주셔서 감사해요. |
| BEG-DAY-01 | 1 | Can I get a small latte, please? | 작은 사이즈 라떼 주세요. |
| BEG-DAY-01 | 2 | For here, please. | 먹고 갈게요. |
| BEG-DAY-01 | 3 | Can I pay by card? | 카드로 계산해도 되나요? |
| BEG-DAY-01 | 4 | No sugar, please. | 설탕은 빼 주세요. |
| BEG-DAY-01 | 5 | That's all, thanks. | 그거면 돼요, 고마워요. |
| BEG-TRV-01 | 1 | I'd like to check in, please. | 체크인하려고요. |
| BEG-TRV-01 | 2 | Here's my passport. | 여기 여권이요. |
| BEG-TRV-01 | 3 | Can I have a window seat? | 창가 자리로 주실 수 있어요? |
| BEG-TRV-01 | 4 | I have one bag to check. | 부칠 가방이 하나 있어요. |
| BEG-TRV-01 | 5 | Which gate is it? | 탑승구가 어디예요? |
| INT-BIZ-01 | 1 | I see your point, but… | 무슨 말씀인지 알겠지만… |
| INT-BIZ-01 | 2 | I'd go with option A, because… | 저는 A안이요. 왜냐하면… |
| INT-BIZ-01 | 3 | That makes sense to me. | 저도 그게 맞는 것 같아요. |
| INT-BIZ-01 | 4 | Can I add something here? | 하나 덧붙여도 될까요? |
| INT-BIZ-01 | 5 | To be honest, I'm not sure that'll work. | 솔직히 그게 될지 잘 모르겠어요. |
| INT-DAY-01 | 1 | I'd like to return this. | 이거 반품하고 싶어요. |
| INT-DAY-01 | 2 | It doesn't fit. | 사이즈가 안 맞아요. |
| INT-DAY-01 | 3 | Can I exchange it for a different size? | 다른 사이즈로 교환할 수 있을까요? |
| INT-DAY-01 | 4 | I have the receipt right here. | 영수증 여기 있어요. |
| INT-DAY-01 | 5 | Could I just get a refund instead? | 대신 그냥 환불받을 수 있을까요? |
| INT-TRV-01 | 1 | There's a problem with my room. | 방에 문제가 있어요. |
| INT-TRV-01 | 2 | The air conditioner isn't working. | 에어컨이 작동하지 않아요. |
| INT-TRV-01 | 3 | Would it be possible to switch rooms? | 방을 바꿀 수 있을까요? |
| INT-TRV-01 | 4 | It's pretty noisy at night. | 밤에 꽤 시끄러워요. |
| INT-TRV-01 | 5 | I'd really appreciate it. | 그렇게 해 주시면 정말 감사하겠어요. |
| ADV-BIZ-01 | 1 | That's a bit higher than we'd budgeted for. | 저희가 잡은 예산보다 좀 높네요. |
| ADV-BIZ-01 | 2 | Is there any flexibility on the price? | 가격 조정 여지가 있을까요? |
| ADV-BIZ-01 | 3 | If we commit to a two-year contract, could you…? | 2년 계약을 약속하면 …해 주실 수 있을까요? |
| ADV-BIZ-01 | 4 | Let me run this by my team. | 팀과 검토해 볼게요. |
| ADV-BIZ-01 | 5 | I think we can meet you halfway. | 중간 정도에서 맞출 수 있을 것 같아요. |
| ADV-DAY-01 | 1 | It wasn't really my cup of tea. | 내 취향은 아니었어. |
| ADV-DAY-01 | 2 | I get why people love it, but… | 사람들이 왜 좋아하는지는 알겠는데… |
| ADV-DAY-01 | 3 | What really stood out to me was… | 나한테 제일 인상적이었던 건… |
| ADV-DAY-01 | 4 | It's worth watching just for the ending. | 결말 하나만으로도 볼 가치는 있어. |
| ADV-DAY-01 | 5 | I'd have to disagree with you there. | 그건 동의 못 하겠어. |
| ADV-TRV-01 | 1 | I think I left my bag on the train. | 기차에 가방을 두고 내린 것 같아요. |
| ADV-TRV-01 | 2 | It's a black backpack with a laptop inside. | 노트북이 들어 있는 검은 백팩이에요. |
| ADV-TRV-01 | 3 | Who should I contact about this? | 이건 어디에 연락해야 하나요? |
| ADV-TRV-01 | 4 | Is there any way to track it down? | 찾을 방법이 있을까요? |
| ADV-TRV-01 | 5 | I'll need a police report for my insurance. | 보험 때문에 경찰 신고서가 필요해요. |

## B. closingPrompt

10번째 AI 응답에서 쓰는 한 문장이다. 사용자가 각 레슨의 C4에 해당하는 말을 하도록 이끌고, 작별 인사는 넣지 않았다.

| 레슨 ID | closingPrompt |
|---------|---------------|
| BEG-DAY-01 | Okay, will that be cash or card? |
| BEG-TRV-01 | Before you go, do you have any questions about your flight? |
| ADV-BIZ-01 | So, where does that leave us — is this something you could sign off on today? |

## C. 모범 대화 교체

사용자 쪽 화자 표기를 9개 레슨 모두 `You`로 통일했다. 그래서 9개 전부를 적는다. 영어와 한국어 뜻이 바뀐 것은 BEG-TRV-01과 ADV-TRV-01뿐이고, 나머지 7개는 화자 표기만 다르다.

### C. BEG-BIZ-01

| # | 화자 | 영어 | 한국어 뜻 |
|---|------|------|----------|
| 1 | Emma | Hi! Can you hear me okay? | 안녕하세요! 제 목소리 잘 들리세요? |
| 2 | You | Yes, I can hear you. Hi, I'm Jihoon from the marketing team. | 네, 잘 들려요. 안녕하세요, 마케팅팀 지훈이에요. |
| 3 | Emma | Nice to meet you, Jihoon. I'm Emma. I'm the project manager. | 반가워요, 지훈 씨. 저는 엠마예요. 프로젝트 매니저예요. |
| 4 | You | Nice to meet you, too. How's your day going? | 저도 반가워요. 오늘 하루 어떠세요? |
| 5 | Emma | Pretty good, thanks. So, what do you do on your team? | 꽤 좋아요, 고마워요. 그럼 팀에서 어떤 일을 하세요? |
| 6 | You | I work on our mobile app. Thanks for joining today. | 저희 모바일 앱 일을 해요. 오늘 참석해 주셔서 감사해요. |
| 7 | Emma | Of course! Okay, let's get started. | 당연하죠! 자, 시작할까요. |

### C. BEG-DAY-01

| # | 화자 | 영어 | 한국어 뜻 |
|---|------|------|----------|
| 1 | Barista | Hi there! What can I get you? | 안녕하세요! 뭐 드릴까요? |
| 2 | You | Hi. Can I get a small latte, please? | 안녕하세요. 작은 사이즈 라떼 주세요. |
| 3 | Barista | Sure. Hot or iced? | 네. 따뜻한 걸로요, 아이스로요? |
| 4 | You | Hot. No sugar, please. | 따뜻한 걸로요. 설탕은 빼 주세요. |
| 5 | Barista | Got it. Anything else? | 알겠습니다. 더 필요하신 건요? |
| 6 | You | That's all, thanks. Can I pay by card? | 그거면 돼요, 고마워요. 카드로 계산해도 되나요? |
| 7 | Barista | Of course. Is that for here or to go? | 그럼요. 드시고 가세요, 가져가세요? |
| 8 | You | For here, please. | 먹고 갈게요. |

### C. BEG-TRV-01

| # | 화자 | 영어 | 한국어 뜻 |
|---|------|------|----------|
| 1 | Agent | Good morning! Where are you flying today? | 안녕하세요! 오늘 어디로 가세요? |
| 2 | You | Hi. I'm flying to Los Angeles. I'd like to check in, please. Here's my passport. | 안녕하세요. 로스앤젤레스에 가요. 체크인하려고요. 여기 여권이요. |
| 3 | Agent | Thank you. Do you have any bags to check? | 감사합니다. 부치실 짐 있으세요? |
| 4 | You | Yes, I have one bag to check. Can I have a window seat? | 네, 부칠 가방이 하나 있어요. 창가 자리로 주실 수 있어요? |
| 5 | Agent | Let me see. Okay, you're in 24A. That's a window seat. | 볼게요. 네, 24A예요. 창가 자리예요. |
| 6 | You | Great. Which gate is it? | 좋아요. 탑승구가 어디예요? |
| 7 | Agent | It's gate 15. Boarding starts at 1:50. | 15번 탑승구예요. 탑승은 1시 50분에 시작해요. |
| 8 | You | Okay, thank you! | 네, 감사합니다! |

### C. INT-BIZ-01

| # | 화자 | 영어 | 한국어 뜻 |
|---|------|------|----------|
| 1 | Mike | So we've got two options. Option A is launching in March with just the core features. Option B is waiting until May and launching everything at once. What do you think? | 자, 안이 두 개예요. A안은 3월에 핵심 기능만 넣어 출시하는 거고, B안은 5월까지 기다렸다가 전부 한 번에 출시하는 거예요. 어떻게 생각해요? |
| 2 | You | I'd go with option A, because we'd get feedback from real users sooner. | 저는 A안이요. 실제 사용자 피드백을 더 빨리 받을 수 있으니까요. |
| 3 | Mike | Hmm, I see where you're coming from, but I'm worried a half-finished app will make a bad first impression. | 음, 무슨 말인지는 알겠는데, 반쯤 완성된 앱이 첫인상을 나쁘게 할까 봐 걱정돼요. |
| 4 | You | I see your point, but the core features are already working well. To be honest, I'm not sure waiting until May will work. Our competitor is launching in April. | 무슨 말씀인지 알겠지만, 핵심 기능은 이미 잘 돌아가요. 솔직히 5월까지 기다리는 게 괜찮을지 모르겠어요. 경쟁사가 4월에 출시하거든요. |
| 5 | Mike | That's a fair point. Can we at least test the main features really well before March? | 일리 있네요. 그럼 적어도 3월 전에 주요 기능은 제대로 테스트할 수 있을까요? |
| 6 | You | That makes sense to me. Can I add something here? We could release the other features in monthly updates. | 저도 그게 맞는 것 같아요. 하나 덧붙여도 될까요? 나머지 기능은 매달 업데이트로 내면 될 것 같아요. |
| 7 | Mike | I like that. Let's bring it to the team on Friday. | 좋네요. 금요일에 팀에 이야기해 봐요. |

### C. INT-DAY-01

| # | 화자 | 영어 | 한국어 뜻 |
|---|------|------|----------|
| 1 | Clerk | Hi there! What can I help you with today? | 안녕하세요! 오늘 무엇을 도와드릴까요? |
| 2 | You | Hi. I'd like to return this. I bought it last week, but it doesn't fit. | 안녕하세요. 이거 반품하고 싶어요. 지난주에 샀는데 안 맞아서요. |
| 3 | Clerk | Oh, sorry to hear that. Do you have the receipt? | 아, 저런. 영수증 있으세요? |
| 4 | You | Yes, I have the receipt right here. Can I exchange it for a different size? | 네, 영수증 여기 있어요. 다른 사이즈로 교환할 수 있을까요? |
| 5 | Clerk | Let me check… I'm sorry, we don't have a large in this color right now. I can order one for you, but it'll take about a week. | 확인해 볼게요… 죄송하지만 지금 이 색은 라지가 없어요. 주문해 드릴 수는 있는데 일주일쯤 걸려요. |
| 6 | You | Hmm, I'd rather not wait. Could I just get a refund instead? | 음, 기다리고 싶지는 않아요. 그냥 환불받을 수 있을까요? |
| 7 | Clerk | Sure, no problem. I'll put it back on your card. | 네, 그럼요. 카드로 환불해 드릴게요. |
| 8 | You | Great. Thanks for your help. | 좋아요. 도와주셔서 감사해요. |

### C. INT-TRV-01

| # | 화자 | 영어 | 한국어 뜻 |
|---|------|------|----------|
| 1 | Clerk | Front desk, this is Sam. How can I help you? | 프런트입니다, 샘입니다. 무엇을 도와드릴까요? |
| 2 | You | Hi, I'm in room 512, and there's a problem with my room. The air conditioner isn't working. | 안녕하세요, 512호인데요, 방에 문제가 있어요. 에어컨이 안 돼요. |
| 3 | Clerk | I'm sorry about that. I can send someone from maintenance right away. | 죄송합니다. 바로 시설 담당자를 보내 드릴게요. |
| 4 | You | Thanks, but it's also pretty noisy at night. Would it be possible to switch rooms? | 고맙지만 밤에 꽤 시끄럽기도 해요. 방을 바꿀 수 있을까요? |
| 5 | Clerk | Let me check… I have a quieter room on the ninth floor. It's a little smaller, though. | 확인해 볼게요… 9층에 더 조용한 방이 있어요. 조금 작긴 하지만요. |
| 6 | You | That's fine. I'd really appreciate it. | 괜찮아요. 정말 감사합니다. |

### C. ADV-BIZ-01

| # | 화자 | 영어 | 한국어 뜻 |
|---|------|------|----------|
| 1 | Karen | Thanks for getting back to me. Have you had a chance to look over the proposal? | 다시 연락 주셔서 감사해요. 제안서 검토해 보셨어요? |
| 2 | You | I have, thanks. To be honest, it's a bit higher than we'd budgeted for — about fifteen percent over. Is there any flexibility on the price? | 네, 봤어요. 솔직히 저희가 잡은 예산보다 좀 높아요 — 15% 정도 초과예요. 가격 조정 여지가 있을까요? |
| 3 | Karen | I hear you. That price already includes our volume discount, so there isn't a lot of room. If you were open to a three-year term, though, I might be able to do something. | 무슨 말씀인지 알아요. 그 가격에 이미 대량 할인이 들어가 있어서 여유가 많진 않아요. 다만 3년 계약을 고려하신다면 뭔가 해 드릴 수 있을지도 몰라요. |
| 4 | You | Three years is a big commitment for us. If we commit to a two-year contract, could you bring it down to fifty thousand? | 3년은 저희에겐 부담이 커요. 2년 계약을 약속하면 5만 달러로 낮춰 주실 수 있을까요? |
| 5 | Karen | Fifty is a stretch. I could probably get you to fifty-four. | 5만은 무리예요. 5만 4천 정도까지는 맞춰 드릴 수 있을 것 같아요. |
| 6 | You | I think we can meet you halfway at fifty-two. Let me run this by my team, and I'll get back to you by Friday. | 중간인 5만 2천에서 맞출 수 있을 것 같아요. 팀과 검토해 보고 금요일까지 답을 드릴게요. |
| 7 | Karen | That's fair. I'll see what I can do on my end, too. | 좋아요. 저도 제 쪽에서 방법을 알아볼게요. |

### C. ADV-DAY-01

| # | 화자 | 영어 | 한국어 뜻 |
|---|------|------|----------|
| 1 | Alex | So? You finally saw Silent Harbor! Wasn't it amazing? | 그래서? 드디어 〈사일런트 하버〉 봤구나! 대단하지 않았어? |
| 2 | You | Honestly, it wasn't really my cup of tea. I get why people love it, but the middle really dragged for me. | 솔직히 내 취향은 아니었어. 사람들이 왜 좋아하는지는 알겠는데, 중간이 너무 늘어지더라. |
| 3 | Alex | Really? I thought the slow pace was the whole point. It builds so much tension. | 정말? 난 느린 전개가 핵심이라고 생각했는데. 긴장감이 엄청 쌓이잖아. |
| 4 | You | I can see that. What really stood out to me was the cinematography — some of those shots were stunning. But I saw the twist coming a mile away. | 그건 인정. 나한테 제일 인상적이었던 건 촬영이야 — 몇몇 장면은 정말 멋있었어. 근데 반전은 훨씬 전부터 보이더라. |
| 5 | Alex | Come on, nobody sees that twist coming! | 에이, 그 반전은 아무도 예상 못 해! |
| 6 | You | I'd have to disagree with you there. They pretty much gave it away in the opening scene. That said, it's worth watching just for the ending. | 그건 동의 못 하겠어. 첫 장면에서 거의 다 알려 줬잖아. 그래도 결말 하나만으로도 볼 가치는 있어. |
| 7 | Alex | Okay, fair enough. I guess we'll have to agree to disagree. | 그래, 인정. 서로 생각이 다른 걸로 하자. |

### C. ADV-TRV-01

| # | 화자 | 영어 | 한국어 뜻 |
|---|------|------|----------|
| 1 | Clerk | Lost and found. What can I do for you? | 분실물 센터입니다. 무엇을 도와드릴까요? |
| 2 | You | Hi. I think I left my bag on the train. I came in on the 10:40 from Washington, and I was in the third car. | 안녕하세요. 기차에 가방을 두고 내린 것 같아요. 10시 40분 워싱턴발 기차로 왔고, 세 번째 칸에 있었어요. |
| 3 | Clerk | Okay. Can you describe the bag for me? | 알겠습니다. 가방 생김새를 말씀해 주시겠어요? |
| 4 | You | Sure. It's a black backpack with a laptop inside. There's a small Korean flag patch on the front pocket. Is there any way to track it down? | 네. 노트북이 들어 있는 검은 백팩이에요. 앞주머니에 작은 태극기 패치가 붙어 있어요. 찾을 방법이 있을까요? |
| 5 | Clerk | Nothing like that has been turned in yet, and the train's already headed back out. But I can file a claim and ask the crew to check. | 아직 그런 물건은 들어온 게 없고, 기차는 이미 다시 출발했어요. 하지만 분실 신고를 접수하고 승무원에게 확인을 요청할 수 있어요. |
| 6 | You | That'd be great. Also, I'll need a police report for my insurance. Who should I contact about this? | 그래 주시면 좋겠어요. 그리고 보험 때문에 경찰 신고서가 필요한데, 이건 어디에 연락해야 하나요? |
| 7 | Clerk | You'll want the Transit Police for that. They're down the hall, past Gate 12. And here's your reference number, so you can check on your claim online. | 그건 교통경찰에 문의하시면 돼요. 복도를 따라 12번 게이트를 지나면 있어요. 그리고 여기 접수 번호예요. 온라인으로 진행 상황을 확인하실 수 있어요. |
| 8 | You | Perfect. Thanks so much for your help. | 잘됐네요. 도와주셔서 정말 감사합니다. |

## D. 따라 하기 동치

| 레슨 ID | 문장 # | 종류 | 목표 표기 | 허용 표기 |
|---------|-------|------|----------|----------|
| BEG-BIZ-01 | 3 | wildcard | Jihoon | - |
| BEG-TRV-01 | 2 | wildcard | Los Angeles | - |
| ADV-BIZ-01 | 6 | alias | upfront | up front |

## 작성 근거와 [가정]

아래는 사람과 developer가 읽는 설명이다. 스크립트가 읽는 내용은 없다.

**closingPrompt (ISS-004)**
- BEG-DAY-01: C4는 카드 결제와 감사 인사다. iter-01 규칙의 "Cash or card?" 선택지를 살렸다. 다른 음료를 시키면 금액이 달라지므로 금액은 넣지 않았다. 7단어.
- BEG-TRV-01: C4는 탑승구나 탑승 시간 질문이다. "flight"로 방향만 주고 "gate"를 대신 말하지 않는다(20-prd §6 원칙 3). 탑승권을 이미 건넨 뒤에도 쓸 수 있다. 11단어.
- ADV-BIZ-01: C4는 결정 보류와 다음 단계다. 장애물 (c) "오늘 확정하자"와 같은 방향의 질문이라 "Let me run this by my team."을 끌어낸다.
- 나머지 6개 레슨은 10번째 응답 기준으로 다시 읽었고, 모두 C4로 이어지고 작별 인사가 없어 원문을 유지한다.

**모범 대화 (ISS-017)**
- BEG-TRV-01: 여권을 2번 줄로 옮겨 탑승구 답(7번)과 감사 인사(8번) 자리를 만들었다. 탑승구 15번, 탑승 1:50, 좌석 24A는 시나리오의 사실과 같다.
- ADV-TRV-01: 직원 답변 두 개를 5번 줄로 합쳐 교통경찰 안내와 접수 번호(7번), 감사 인사(8번)를 넣었다. "보통 몇 시간 걸려요" 안내는 줄 수 때문에 뺐고 시나리오에는 남아 있다.
- 두 레슨 모두 목표 표현 5개가 대화에 그대로 들어 있다.

**[가정]**
1. 사용자 쪽 화자 표기는 `You`다. 화자 칸은 영어만 허용되고, 어느 줄이 내 대사인지 바로 보인다. AI 쪽 표기(이름 또는 직무)는 ISS-017 범위가 아니라 그대로 두었다.
2. ADV-DAY-01의 영화 제목에서 기울임 표시(별표)를 뺐다. 지금 파서도 별표를 지우므로 JSON 문장은 바뀌지 않는다.
3. "iced"는 따라 하기 문장에 없어 D절에 넣지 않았다(30-design ADR-013과 같음).

**점검**
- [x] A절 45행, 영어는 iter-01 목표 표현과 같은 글자, 한국어 뜻은 모두 한글 포함
- [x] B절 3행, 초급 2개는 12단어 이하, 작별 인사 없음
- [x] C절 9개 레슨 66줄, 각 4~8줄, 첫 줄은 AI 쪽, 마지막 줄은 물음표로 끝나지 않음
- [x] D절 3행, 목표 표기는 해당 문장 안의 연속된 단어
