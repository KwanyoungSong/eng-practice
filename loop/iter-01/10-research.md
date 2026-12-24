---
doc_id: iter-01/10-research
stage: research
iteration: 1
author_agent: researcher
inputs: [docs/project-brief]
status: ready            # draft | ready | approved | rejected | blocked
next_agent: planner
issues_closed: []
issues_opened: []
updated: 2026-12-24
---

# 10. 리서치 보고서

> 조사일: 2026-12-24. 가격·무료 등급·한도는 모두 이 날짜에 열람한 내용 기준이며 바뀔 수 있다.
> 브리프 §8 확정 답변(기기 4종 / 음성 우선 / 무료만)을 전제로 조사했다.

## 요약 (5줄 이내)
1. 근거가 가장 탄탄한 방법은 **상호작용 중 교정 피드백**(특히 스스로 고치게 하는 prompt형), **과제 기반 역할극(TBLT)**, **간격 반복**, **명시적 교정이 붙은 ASR 발음 연습**이다. 쉐도잉은 운율·이해도에 효과가 있지만 근거 수준이 낮다 [S1–S9].
2. 레벨은 초급=A1–A2, 중급=B1–B2(초반), 고급=B2(후반)–C1로 매핑하고, can-do 문장은 CEFR 자기평가표를 쓴다 [S10, S11].
3. **무료만으로 음성 우선 MVP는 가능하다**: 기기 내장 STT/TTS(iOS Speech/AVSpeechSynthesizer, Android SpeechRecognizer/TextToSpeech)와 Gemini API 무료 등급(LLM)을 프록시 서버(Cloudflare Workers 무료)를 거쳐 쓰는 **턴제 음성 대화**가 비용 0원이다. 실시간 음성(Live API)은 무료지만 한도가 낮고, 정식 발음 평가는 무료로 쓸 수 있는 범위가 불확실하다 [S14–S24].
4. 무료 Apple 계정으로 iPhone/iPad 실기기 설치는 되지만 **7일마다 다시 빌드해 설치**, 기기당 앱 3개, 등록 기기 3대, Mac+Xcode 필수, EAS 클라우드 빌드로 실기기 설치 불가, 푸시·인앱결제·Sign in with Apple 불가 [S25, S26]. Android는 ADB 설치로 제약이 거의 없다 [S27].
5. 경쟁 앱(Speak, Duolingo Max, ELSA, Praktika)은 AI 음성 대화를 월 약 $18~40 유료 등급에 묶어 둔다. 무료 개인용 앱이 차별화할 지점은 "레벨×상황 역할극 + 대화 후 교정 + 틀린 표현 복습"이다 [S28–S31].

## 1. 회화 향상 학습 방법
| # | 방법 | 효과 근거(출처) | 적합 레벨 | 앱 구현 방식 |
|---|------|----------------|-----------|-------------|
| M1 | **상호작용 + 교정 피드백** (recast/prompt) | Mackey & Goo(2007) 메타분석: 상호작용 중 교정 피드백 효과 즉시 사후검사 d=0.71, 지연 사후검사 d=1.09 [S1]. Lyster & Saito(2010): 교실 연구 15편, 학습자 827명. 오류를 다시 말해주는 recast보다 스스로 고치게 하는 **prompt가 효과가 더 큼**, 자유 발화 측정에서 효과가 가장 뚜렷 [S2]. 반론: 실험실 연구 효과가 교실보다 크고 비교 설계가 약하다는 지적 [S1, S2] | 전 레벨 | 대화 중에는 가벼운 recast, 대화가 끝난 뒤 "이렇게 말해 보세요"로 다시 말하게 하는 prompt. 학습자 발화를 STT로 받아 LLM이 오류 분류·교정 |
| M2 | **과제 기반 역할극 (TBLT, 출력 가설)** | Bryfonski & McKay(2019) 메타분석: 장기 TBLT 효과 d=0.93 [S3]. 재분석(Xuan 외 2025)은 g=0.61로 더 낮게 봄, Boers 외(2021)는 비교군 문제로 해석에 주의하라고 함 [S3]. Swain의 출력 가설: 말해 보면서 자기 지식의 빈틈을 알아차린다(noticing gap). 반론: Krashen은 출력이 습득의 원인이 아니라 결과라고 봄 [S4] | 초급 후반~고급 | 상황별 장면(§3)의 목표가 있는 역할극(예: "호텔 방을 바꿔 달라고 하기"). 목표 달성 여부를 판정 |
| M3 | **이해 가능한 입력** (i+1) | Krashen의 입력 가설: 이해 가능한 입력이 필수라는 점은 널리 받아들여지지만 "출력은 역할이 없다"는 강한 주장은 논쟁적 [S4] | 전 레벨 (특히 초급) | 레벨에 맞춘 모범 대화를 TTS로 들려주고 자막 제공. LLM 응답 길이·어휘를 레벨별로 제한(§2 어휘 기준) |
| M4 | **간격 반복 (SRS)** | Cepeda 외(2006) 메타분석: 실험 317개, 측정 839건. 학습 간격과 기억 유지 기간이 함께 작용하며, 오래 기억할수록 최적 간격이 길어짐 [S5] | 전 레벨 | 대화에서 틀린 표현·새 청크를 복습 카드로 만들어 1일→3일→7일… 간격으로 다시 말하게 함(듣기→말하기) |
| M5 | **청크(정형 표현) 학습** | Wood(2006, 2009), Boers 외(2006): 정형 표현이 유창성과 인지된 말하기 능력을 높인다는 연구. 다만 소규모·오래된 연구라 재현 연구가 요청됨 [S6] | 초급~중급 | 장면별 핵심 표현 5~10개("Could I get…", "I was wondering if…")를 레슨 단위로 묶어 제시 |
| M6 | **ASR 기반 발음 연습 (명시적 피드백)** | Ngo, Chen & Lai(2024) 메타분석: 연구 15편, ASR 전체 효과 g=0.69. 명시적 교정 피드백이 있을 때 효과가 큼, 개별 음(segmental)에는 크고 운율(suprasegmental)에는 작음, 성인·중급에 효과가 큼, 짧은 기간은 차이 없음, 혼자 연습할 때는 효과가 작음 [S7]. CAPT 체계적 문헌 검토도 효과 있다고 보고 [S8] | 초급~중급 | 따라 말한 문장을 STT로 받아 목표 문장과 단어 단위로 비교해 틀린 단어를 강조(무료). 음소 수준 점수는 발음 평가 API가 필요(§5) |
| M7 | **쉐도잉** | 44개 연구 체계적 문헌 검토(옥스퍼드 석사논문, 2024): 이해도·명료도·억양 인상, 운율 등 suprasegmental 측면이 개선됨. 개별 음 발음은 결론 불충분, 방법론 문제(설문 의존) 지적 [S9]. 한 학기 쉐도잉 후 속도 유창성은 유의한 변화 없음(L2 일본어 연구) [S9] | 초급~중급 | TTS 문장 듣기 → 동시/직후 따라 말하기 → 녹음 다시 듣기 → STT로 단어 일치율 표시. 속도 조절(0.75x/1.0x) |

**정리**: M6(ASR)은 운율보다 개별 음에, M7(쉐도잉)은 개별 음보다 운율에 강하다는 결과가 나와 있어 서로 보완한다. M1+M2(역할극 후 교정)가 회화 향상의 중심이다.

## 2. 레벨 ↔ CEFR 매핑
can-do 문장은 CEFR Companion Volume 자기평가표(Spoken interaction / Spoken production)를 인용했다 [S10]. 어휘 기준은 Oxford 3000(A1–B2 핵심어 3,000개)과 Oxford 5000(B2–C1 2,000개 추가)이다 [S11]. 앱 레벨 3단계와 CEFR 6단계 사이의 경계는 `[가정]`이다(공식 매핑 없음).

| 앱 레벨 | CEFR | 목표 능력 (can-do) | 어휘·문장 기준 |
|---------|------|-------------------|---------------|
| 초급 | A1–A2 | "I can ask and answer simple questions in areas of immediate need or on very familiar topics." (A1) / "I can communicate in simple and routine tasks requiring a simple and direct exchange of information on familiar topics and activities." "I can handle very short social exchanges…" (A2) [S10] | Oxford 3000 중 A1–A2 단어 [S11]. 한 문장 짧은 발화, 현재·과거 단순 시제, 고정 표현 위주 `[가정]`. TTS 0.8x 속도 옵션 |
| 중급 | B1–B2(초반) | "I can deal with most situations likely to arise whilst travelling…" "I can enter unprepared into conversation on topics that are familiar…" (B1) / "I can interact with a degree of fluency and spontaneity that makes regular interaction with native speakers quite possible." "I can take an active part in discussion in familiar contexts, accounting for and sustaining my views." (B2) [S10] | Oxford 3000 전체(A1–B2) [S11]. 2~3문장 연결, 이유·의견 말하기("because", "I think…") `[가정]` |
| 고급 | B2(후반)–C1 | "I can express myself fluently and spontaneously without much obvious searching for expressions." "I can use language flexibly and effectively for social and professional purposes." "I can formulate ideas and opinions with precision…" (C1) [S10] | Oxford 5000(B2–C1) [S11]. 협상·완곡 표현·관용어, 정상 속도 TTS `[가정]` |

C2는 MVP 범위 밖으로 두기를 권한다 `[가정]`.

## 3. 상황별 세부 장면
장면 목록은 CEFR can-do(여행 상황 대처, 친숙한 주제의 즉흥 대화, 토론 참여 등)[S10]와 브리프 예시(회의·이메일·통화 / 카페·이웃 / 공항·호텔)를 바탕으로 구성한 후보다. 장면 선정 자체에 대한 실증 근거는 없다 `[가정]`.

| 상황 | 장면 후보 (≥5) |
|------|---------------|
| 비즈니스 | ① 자기소개·스몰토크(첫 미팅) ② 회의에서 의견 말하기·동의/반대 ③ 전화/화상 통화 일정 잡기·변경 ④ 진행 상황 보고(standup) ⑤ 이메일 내용을 말로 설명·요청하기 ⑥ 발표 후 Q&A ⑦ 가격·조건 협상(고급) |
| 일상 | ① 카페·식당 주문 ② 이웃·동료와 날씨·주말 이야기 ③ 길 묻기·대중교통 ④ 쇼핑·교환·환불 ⑤ 병원·약국에서 증상 설명 ⑥ 취미·영화 이야기(의견 교환) ⑦ 약속 잡기·초대 거절 |
| 여행 | ① 공항 체크인·수하물 ② 출입국 심사 ③ 호텔 체크인·방 문제 해결 ④ 택시·렌터카 ⑤ 관광지 티켓·투어 문의 ⑥ 식당 예약·알레르기 설명 ⑦ 분실물·긴급 상황 |

## 4. 경쟁 앱 비교
가격은 지역·프로모션마다 달라 출처끼리 서로 맞지 않는다. 한국 앱스토어 가격은 확인하지 못했다(조사일 2026-12-24).

| 앱 | 회화 기능 | 가격 모델 | 강점 | 약점 | 시사점 |
|----|----------|----------|------|------|-------|
| Speak | 말하기 중심 레슨, AI 튜터, AI Tutor Call(2026-10 출시, 전체 이용은 Premium Plus) [S28] | 7일 무료 체험 후 구독. 미국 App Store: Premium $17.99/월·$83.99/년, Premium Plus $39.99/월·$164.99/년 [S28] | 말하기 분량이 많음, 실수 기반 맞춤 복습(Premium Plus) [S28] | 무료 등급이 사실상 없음, 핵심 AI 기능이 상위 등급 [S28] | "실수 기반 복습"은 우리 M4(SRS)와 같은 방향 → MVP에 포함할 가치가 있음 |
| Duolingo Max | Video Call(캐릭터 Lily와 통화), Roleplay [S29] | 공식 가격 미공개. 추적 사이트: 미국 약 $29.99/월·$167.99/년 [S29]. Video Call이 Super로 내려왔다는 보도도 있어 상충 [S29] | 게임화, 대규모 사용자 | 회화는 부가 기능이고, 상황·레벨 세분화가 약함 `[가정]` | 짧고 가벼운 음성 통화 형식이 진입 장벽을 낮춤 |
| ELSA Speak | 발음 평가(소리·강세·억양·유창성, 색상 피드백), AI 역할극 [S30] | 무료 등급 + Pro/Premium. 출처마다 연 약 $90~$159.99 [S30] | 음소 단위 발음 피드백이 정교함 [S30] | AI 역할극은 하위 등급에서 제한(공식 지원 페이지) [S30] | 발음 점수는 유료 API 수준이 필요 → 우리는 "이후" 단계로 |
| Praktika | AI 아바타 튜터와 음성 대화, 즉시 피드백, 튜터 메모리 [S31] | 무료 다운로드(아바타 3개·말하기 제한), Premium: App Store 표기 $39.99, 3개월 $19.99 프로모션 [S31] | 아바타 몰입감, 무료 체험 범위가 명확 [S31] | 가격이 불투명하다는 평가 [S31] | 무료 등급의 "제한된 말하기" 설계는 나중의 무료+프리미엄 모델에 참고가 됨 |

## 5. 기술 선택지 비교 (조사일: 2026-12-24)
| 영역 | 후보 | 비용(무료 등급) | 지연 | 품질/한국 사용자 | 비고 |
|------|------|----------------|------|-----------------|------|
| 프레임워크 | **React Native + Expo** | 무료(오픈소스). Expo Go는 Apple 계정 없이 사용 가능하지만 내장 모듈만 사용 가능 [S26] | 해당 없음 | New Architecture로 Flutter와의 성능 격차가 크게 줄었다는 평가 [S33] | `expo-speech`(TTS) 공식 SDK [S16], `expo-speech-recognition`(STT, 커뮤니티)은 **development build 필요** [S15] → iOS는 Mac+무료 Personal Team으로 로컬 빌드 |
| 프레임워크 | Flutter | 무료(오픈소스) | 해당 없음 | 자체 렌더링, 공식 웹 타깃 [S33] | `speech_to_text`(기기 엔진 래퍼, 짧은 문장용), `flutter_tts` [S17]. 태블릿 레이아웃은 두 프레임워크 모두 근거 자료 부족 [S33] |
| STT | **iOS 내장** SFSpeechRecognizer / SpeechAnalyzer | 무료(OS 기능). 한도: 기기당 시간당 요청 1000회, 작업당 약 1분 [S12] | 기기 내 처리 가능(`requiresOnDeviceRecognition`, 기기가 지원할 때만) [S12] | iOS 26 SpeechAnalyzer는 긴 오디오에 맞게 설계됨 [S13]. 한국인 억양 영어 정확도 자료 없음 `[가정]` | 1분 제한이 기기 내 모드에도 걸리는지 보고가 엇갈림 → 실기기 검증 필요 [S12] |
| STT | **Android 내장** SpeechRecognizer | 무료(OS 기능), 공식 문서에 과금 언급 없음 [S14] | `createOnDeviceSpeechRecognizer`/`EXTRA_PREFER_OFFLINE`로 기기 내 처리 가능, 기본 API는 원격 서버로 보낼 수 있음 [S14] | 기기·엔진별 차이, 언어 모델 설치 여부를 확인해야 함 [S15] | 기기 내 인식이 없으면 `ERROR_LANGUAGE_NOT_SUPPORTED` [S14] |
| STT | Cloudflare Workers AI Whisper (large-v3-turbo) | 하루 10,000 Neurons 무료(Workers Free 포함). turbo는 오디오 1분당 46.63 Neurons → 하루 약 214분(계산값) [S18] | 서버 왕복 `[가정]` | Whisper 계열, 억양에 강하다는 평가가 있으나 이번 조사에서 확인 못 함 `[가정]` | 기기 STT 실패 시 대체로 사용 가능 |
| STT | Groq Whisper | 무료 등급: 시간당 오디오 7,200초 등(출처마다 다름) [S19] | 빠름(자사 주장) `[가정]` | 상동 | 공식 표에서 무료 한도를 확인하지 못함 |
| STT | Azure Speech F0 | 실시간 STT 월 5시간 무료 [S20] | 스트리밍 | 상용 수준 `[가정]` | Azure 가입 필요 |
| TTS | **기기 내장** (AVSpeechSynthesizer / Android TextToSpeech, `expo-speech`·`flutter_tts`) | 무료 | 기기 내 처리, 매우 낮음 `[가정]` | 음성 목록이 기기마다 다르고 Enhanced 등급이 있음 → `getAvailableVoicesAsync()`로 런타임에 선택 [S16] | 오프라인 사용 가능. 기기 간 음색 일관성은 떨어짐 |
| TTS | Cloudflare MeloTTS | 1분당 18.63 Neurons → 무료로 하루 약 537분(계산값, STT·LLM과 한도 공유) [S18] | 서버 왕복 | 품질 미확인 `[가정]` | 기기 간 같은 음색이 필요할 때 |
| TTS | Gemini TTS (3.8 Flash TTS 등) | 무료 등급 "Free of charge" [S21]. 무료 한도는 rate-limits 표에 없음 [S22] | 미확인 | 미확인 | 무료 등급 데이터는 제품 개선에 사용됨 [S21] |
| TTS | Azure Neural TTS F0 | 월 50만 자 무료 [S20] | 낮음 `[가정]` | 상용 수준 `[가정]` | |
| 실시간 음성 대화 | **턴제 파이프라인** (기기 STT → 프록시 → LLM 텍스트 → 기기 TTS) | 전부 무료 등급 안에서 가능 | STT 끝 + LLM 응답 + TTS 시작. 측정치 없음 `[가정]` (1~3초 예상) | 교정용 텍스트(자막)가 자연스럽게 남아 M1 피드백에 유리 | **MVP 추천**. API 키는 프록시에만 둠(브리프 §4) |
| 실시간 음성 대화 | Gemini Live API (Gemini Live 1 / 4 Live 등) | 무료 등급 "Free of charge" [S21]. Gemini Live 1 무료: 분당 5회, 하루 20회, 65k TPM, 동시 세션 5개 공유 [S22] | 공식 수치 없음. 포럼 보고: 0.3초~6초로 편차가 크고 세션이 길수록 증가 [S23] | 30종 HD 음성 [S24] | 오디오 세션 최대 15분, 연결 약 10분 [S24]. 무료 등급 지연 악화 보고 1건 [S23]. 하루 20회 한도는 개인 연습에는 쓸 만하지만 MVP 기본값으로는 불안정 → "실험/이후" |
| 발음 평가 | **무료 대용**: 기기 STT 결과 vs 목표 문장 단어 비교 | 무료 | 즉시 | 음소·강세 점수가 아님. 단어 일치율 수준 `[가정]` | 쉐도잉 피드백 MVP용. ASR 메타분석상 "명시적 피드백"이 효과적 [S7] |
| 발음 평가 | Azure Pronunciation Assessment | F0에 별도 무료 한도 표시 없음, "표준 STT와 같이 과금"(FAQ) [S20]. F0 STT 5시간에 포함되는지 공식 확인 안 됨 [S20, S34] | 스트리밍 | 정확도·유창성·완성도·운율(운율은 en-US만), 대본 없는 평가 지원 [S35] | 포함된다면 월 5시간 무료로 개인용 충분. **열린 질문** |
| 발음 평가 | OpenPronounce / wav2vec2 GOP (자가 호스팅) | 무료(오픈소스) | 서버 필요 | 초기 단계 프로젝트, 억양이 강하거나 잡음이 있으면 성능 저하(README) [S36] | 무료 서버 GPU가 없어 "이후" 검토 |
| LLM | **Gemini API 무료 등급** (3.8 Flash, 3.5 Flash-Lite 등) | 입력·출력 "Free of charge" [S21]. 한국은 이용 가능 지역 [S37]. 무료 RPM/RPD는 공식 표에서 확인 못 함 [S22] | 미확인 | 미확인 | **무료 등급 데이터는 Google 제품 개선에 사용됨** [S21] → 음성 원문 대신 텍스트만 전송 권장, 상용화 때는 유료 등급 검토 |
| LLM | Cloudflare Workers AI (Llama 3.1 8B fp8-fast, Gemma 등) | 하루 10,000 Neurons 무료. llama-3.1-8b-fp8-fast: 입력 100만 토큰당 4,119, 출력 34,868 Neurons [S18] | 엣지 실행 | 소형 모델이라 교정 품질이 낮을 수 있음 `[가정]` | 프록시와 같은 플랫폼 → Gemini 한도 초과 시 대체로 사용 |
| LLM | Groq (Llama 3.1 8B / 3.3 70B) | 무료: 8B 하루 14,400회·50만 토큰, 70B 하루 1,000회·10만 토큰(서드파티 집계) [S19] | 빠름 `[가정]` | 70B는 교정 품질 기대 `[가정]` | 공식 표에서 재확인 필요 |
| 프록시 | Cloudflare Workers (Free) | Workers AI 무료 한도는 Workers Free에도 적용 [S18] | 엣지 | 해당 없음 | API 키를 앱에 두지 않는 브리프 §4 조건 충족. 대안: Firebase AI Logic(Live API 클라이언트 연동) [S24] |

### 5-1. 무료만으로 음성 우선을 어디까지 할 수 있나
| 기능 | 무료 가능 여부 | 수단 |
|------|--------------|------|
| TTS(원어민 음성 듣기) | 가능 | 기기 내장 TTS [S16]. 음질이 부족하면 MeloTTS/Gemini TTS 무료 [S18, S21] |
| STT(말하기 인식) | 가능 | 기기 내장 STT [S12–S15]. iOS 1분 제한 → 발화를 짧은 턴으로 나눔 |
| 쉐도잉 피드백 | 가능 (단어 단위) | STT 결과와 목표 문장 비교 |
| AI 역할극 음성 대화 | 가능 (턴제) | 기기 STT → LLM 무료 등급 → 기기 TTS |
| 대화 후 교정·더 나은 표현 | 가능 | LLM 무료 등급 |
| 실시간(끼어들기 가능한) 음성 대화 | 제한적 | Gemini Live 무료(하루 20회 등) [S22], 지연 편차 큼 [S23] → "실험/이후" |
| 음소·강세·운율 점수 | 불확실 | Azure 발음 평가가 F0 무료 시간에 포함되는지 미확인 [S20] → "이후" (대안: 단어 비교) |

### 5-2. 무료 Apple 계정으로 iPhone/iPad 실기기 설치할 때의 제약
| 항목 | 제약 | 출처 |
|------|------|------|
| 설치 경로 | Xcode에 Apple 계정 로그인 → "Personal Team"으로 서명해 본인 기기에 설치 | [S25] |
| 유효 기간 | 프로비저닝 프로파일 **7일** 후 만료 → 다시 빌드해 설치해야 함 (앱이 열리지 않음) | [S25, S26] |
| 앱·기기 수 | 기기당 앱 **3개**, 등록 기기 **3대**(7일 후 만료), App ID 10개(7일 후 만료) | [S25] |
| 필요 장비 | **Mac + Xcode** 필요. EAS Build(클라우드) 결과물을 실기기에 설치하려면 유료 프로그램 필요 | [S26] |
| 배포 | 다른 사람에게 빌드 공유 불가, TestFlight/App Store Connect는 멤버십 필요 | [S25, S26] |
| 기능 | 원격 푸시, 인앱결제, Sign in with Apple, iCloud, Apple Pay 등 불가. 로컬 알림, Background Modes, Keychain Sharing은 가능 | [S26] |
| Expo Go | Apple 계정 없이 사용 가능하지만 내장 SDK만 사용 가능 → `expo-speech-recognition` 같은 네이티브 모듈은 development build 필요 | [S15, S26] |

**영향**: iPhone+iPad 2대는 기기 3대 한도 안에 들어간다. 7일마다 다시 설치하는 일은 개인용이면 감수할 만하다. 원격 푸시·Sign in with Apple·인앱결제는 MVP 범위에서 빼야 한다(결제는 이미 범위 밖). 복습 알림은 로컬 알림으로 대신한다.

**Android 참고**: 본인 기기에 ADB로 미인증 앱을 설치하는 방식은 계속 허용된다. 개발자 인증 의무화는 2026-09에 일부 국가부터 시작하고 2027년에 전 세계로 확대된다(한국은 초기 국가가 아님). 무료 "제한 배포 계정"은 기기 50대까지 가능하다 [S27].

## 6. 추천 학습 루틴
1회 15분, 음성 우선 (근거: §1의 M번호). 시간 배분은 `[가정]`이다.

| 순서 | 시간 | 활동 | 근거 |
|------|-----|------|------|
| 1. 복습 워밍업 | 2분 | 지난번 틀린 표현·청크 카드 3~5개를 듣고 말하기(SRS 일정에 따라) | M4, M5 |
| 2. 입력 | 2분 | 오늘 장면의 모범 대화를 TTS로 듣기(자막 켜기/끄기), 핵심 청크 3개 | M3, M5 |
| 3. 쉐도잉 | 3분 | 핵심 문장 3~5개 따라 말하기 → 단어 일치 피드백 → 1회 다시 말하기 | M7, M6 |
| 4. 역할극 | 5분 | AI와 목표 있는 장면 대화(턴제 음성), 대화 중에는 가벼운 recast만 | M2, M1 |
| 5. 피드백 | 2분 | 대화 후 교정 3개 이내 + 더 나은 표현 → 직접 다시 말하게 함(prompt) | M1 |
| 6. 마무리 | 1분 | 틀린 표현을 복습 카드로 저장, 다음 복습 일정 표시 | M4 |

레벨별 조정: 초급은 입력·쉐도잉 비중을 늘리고 역할극 턴을 짧게, 고급은 역할극을 7분으로 늘리고 쉐도잉을 줄인다 `[가정]`. ASR 효과는 짧은 기간에는 나타나지 않으므로 [S7] 꾸준히 하도록 연속 학습일을 기록하는 것을 권한다.

## 7. 열린 질문 / [가정] 목록
1. **Azure 발음 평가 무료 범위**: F0의 실시간 STT 월 5시간에 발음 평가가 포함되는지 공식 확인을 못 했다 [S20, S34]. → 포함되지 않으면 음소 단위 발음 점수는 "이후" 단계로.
2. **Gemini 무료 등급 텍스트 모델 한도**: 3.8 Flash / Flash-Lite의 무료 RPM·RPD가 공식 rate-limits 표에 없다 [S22]. AI Studio 대시보드에서 프로젝트별로 확인해야 한다.
3. **Gemini 무료 등급 데이터 사용**: 무료 등급 입력은 Google 제품 개선에 쓰인다 [S21]. 개인용이면 감수할지, 음성 원문 전송을 금지할지 사람의 판단이 필요하다(브리프 §5 개인정보).
4. **iOS STT 1분 제한**: 기기 내 모드에도 적용되는지 보고가 엇갈린다 [S12]. 실기기 테스트가 필요하다. iOS 26 SpeechAnalyzer를 쓰려면 최소 iOS 버전을 정해야 한다 [S13].
5. **사용자 기기의 OS 버전**: iPhone/iPad/Android 기기 4종의 OS 버전과 기기 내 STT 지원 여부를 모른다 `[가정]`.
6. **한국인 억양 영어 인식 정확도**: 기기 STT·Whisper 모두 한국어 화자 영어에 대한 정량 자료를 찾지 못했다 `[가정]`.
7. **턴제 음성 대화 지연**: 기기 STT→LLM→TTS 왕복 지연 측정치가 없다(1~3초 예상) `[가정]`.
8. **Mac 보유 및 7일 재설치 감수**: 무료 Apple 계정으로 iOS를 설치하려면 Mac+Xcode가 필요하고 7일마다 다시 설치해야 한다 [S25, S26]. 사람이 이를 감수할지 확인이 필요하다(유료 $99/년 대안은 "무료만" 원칙과 충돌).
9. 레벨 3단계 ↔ CEFR 경계, 장면 목록, 루틴 시간 배분은 근거 기반 제안이지만 세부값은 `[가정]`이다.
10. 경쟁 앱 한국 가격은 확인하지 못했다(미국·일본 기준).

## 8. 출처
(모두 2026-12-24 검색·열람)
- [S1] Mackey & Goo(2007) 메타분석 인용 — https://escholarship.mcgill.ca/downloads/6w924g64b , https://eprints.lancs.ac.uk/id/eprint/59863/
- [S2] Lyster & Saito(2010), Oral feedback in classroom SLA, SSLA 32 — https://www.cambridge.org/core/product/4999EE1C8379B2BF026B148EAF373CA1 , https://discovery-pp.ucl.ac.uk/10066737/1/Saito%20AAM%20LIA-Lyster%20%26%20Saito-2010.pdf
- [S3] Bryfonski & McKay(2019) TBLT 메타분석 및 재분석·비판 — https://eld.bl.uk/catalog/100089188607_0x000001 , https://resolve.cambridge.org/core/journals/studies-in-second-language-acquisition/article/call-for-cautious-interpretation-of-metaanalytic-reviews/76C39A1C16E34AEA928E69FF89F69E72 , https://core.ac.uk/download/475152366.pdf
- [S4] 입력 가설·출력 가설 — https://en.wikipedia.org/wiki/Comprehensible_output , https://www.k-state.edu/psych/vcl/documents/Loschky_2004_Comprehensible%20input%20and%20second%20language%20acquisition.pdf , https://dergipark.org.tr/en/download/article-file/1187987
- [S5] Cepeda et al.(2006), Psychological Bulletin 132(3) — https://pubmed.ncbi.nlm.nih.gov/16719566/
- [S6] 정형 표현과 유창성(Wood, Boers 외) 및 재현 요청 — https://resolve.cambridge.org/core/journals/language-teaching/article/abs/replication-research-in-pedagogical-approaches-to-spoken-fluency-and-formulaic-sequences-a-call-for-replication-of-wood-2009-and-boers-eyckmans-kappel-stengers-demecheleer-2006/8D7676F9CA677D380F6B3870CE20DA9F , https://journals.lib.unb.ca/index.php/CJAL/article/download/19898/21737
- [S7] Ngo, Chen & Lai(2024), ASR in ESL/EFL pronunciation 메타분석, ReCALL — https://www.cambridge.org/core/journals/recall/article/effectiveness-of-automatic-speech-recognition-in-eslefl-pronunciation-a-metaanalysis/A915444CF252B61D14961D2FE733822D
- [S8] Amrate & Tsai(2025), CAPT 체계적 문헌 검토, ReCALL — https://resolve-he.cambridge.org/core/journals/recall/article/computerassisted-pronunciation-training-a-systematic-review/71E786F7DFC99727837909FDED7A2320
- [S9] 쉐도잉 체계적 문헌 검토(Oxford) 및 유창성 연구(Purdue) — https://ora.ox.ac.uk/objects/uuid:3104cae1-3a6b-400a-b173-de44384238d2 , https://hammer.purdue.edu/articles/thesis/Effects_of_Autonomous_Shadowing_Practice_on_Oral_Fluency_Development/19606060/1
- [S10] CEFR Companion Volume Appendix 2, Table 2 Self-assessment grid — https://wb.zhb.tu-dortmund.de/storages/wb-zhb/r/Formulare/CEFR-Table-2-Self-assessment-grid-with-online-interaction-and-mediation.pdf
- [S11] Oxford 3000 / 5000 — https://www.oxfordlearnersdictionaries.com/about/wordlists/oxford3000-5000
- [S12] Apple Speech 프레임워크 한도 — https://developer.apple.com/library/archive/qa/qa1951/_index.html , https://developer.apple.com/documentation/speech/sfspeechrecognitionrequest/requiresondevicerecognition , https://developer.apple.com/forums/thread/131940
- [S13] WWDC25 SpeechAnalyzer — https://developer.apple.com/videos/play/wwdc2025/277/
- [S14] Android SpeechRecognizer — https://developer.android.com/reference/android/speech/SpeechRecognizer , https://developer.android.com/reference/android/speech/RecognizerIntent , https://developers.meta.com/vr/documentation/android-apps/speech-recognition/
- [S15] expo-speech-recognition — https://github.com/jamsch/expo-speech-recognition
- [S16] expo-speech — https://docs.expo.dev/versions/latest/sdk/speech/
- [S17] Flutter speech_to_text / flutter_tts — https://pub.dev/documentation/speech_to_text/latest/ , https://pub.dev/documentation/flutter_tts/latest/
- [S18] Cloudflare Workers AI 가격 (열람) — https://developers.cloudflare.com/workers-ai/platform/pricing/
- [S19] Groq 무료 한도 — https://console.groq.com/docs/rate-limits , https://www.developersdigest.tech/rate-limits/groq
- [S20] Azure Speech 가격 (열람) — https://azure.microsoft.com/en-us/pricing/details/speech/
- [S21] Gemini API 가격 (열람) — https://aistudio.google.com/docs/pricing
- [S22] Gemini API rate limits (열람) — https://aistudio.google.com/docs/rate-limits
- [S23] Gemini Live 지연 포럼 보고 — https://discuss.ai.google.dev/t/live-api-5-6-second-response-latency/123254 , https://discuss.ai.google.dev/t/gemini-live-api-native-audio-response-latency-gradually-increases-during-long-sessions/115508 , https://discuss.ai.google.dev/t/gemini-3-5-live-translate-preview-started-having-long-audio-and-text-translation-delays-on-the-free-tier/179803
- [S24] Firebase AI Logic Live API limits (열람) — https://firebase.google.com/docs/ai-logic/live-api/limits-and-specs
- [S25] Apple 멤버십 비교 (열람) — https://developer.apple.com/support/compare-memberships/
- [S26] Expo 블로그, Apple Developer Program free vs paid (2026-11-02, 열람) — https://expo.dev/blog/apple-developer-program-explained-free-vs-paid
- [S27] Android 개발자 인증 (열람) — https://support.google.com/android-developer-console/answer/16561738?hl=en , https://android-developers.googleblog.com/2026/03/android-developer-verification.html
- [S28] Speak — https://apps.apple.com/us/app/speak-learn-english/id1286609883 , https://androidauthority.com/speak-ai-tutor-call-3725246 , https://eikaiwa.weblio.jp/ninja-eikaiwa/speak-app-cost
- [S29] Duolingo Max — https://blog.duolingo.com/duolingo-max , https://familypro.io/en/blog/duolingo-max-vs-super , https://www.toolsurf.com/duolingo-price/
- [S30] ELSA Speak — https://apps.apple.com/us/app/elsa-learn-and-speak-english/id1083804886 , https://elsanow.freshdesk.com/en/support/solutions/articles/31000178976-choosing-the-right-elsa-plan-free-vs-pro-vs-premium
- [S31] Praktika — https://apps.apple.com/us/app/praktika-ai-language-tutor/id1624701477 , https://intercom.help/praktika-ai/en/articles/11684862-pricing-subscription-transparency
- [S33] Flutter vs React Native(Expo) 2026 비교 — https://www.mobiloud.com/blog/flutter-vs-expo , https://adapty.io/blog/flutter-vs-react-native/
- [S34] Azure 발음 평가 가격 Q&A — https://learn.microsoft.com/en-us/answers/questions/5608069/pricing-and-usage-of-pronunciation-assessment-feat
- [S35] Azure 발음 평가 사용법 — https://learn.microsoft.com/en-ca/azure/ai-services/speech-service/how-to-pronunciation-assessment
- [S36] OpenPronounce — https://github.com/Halleck45/OpenPronounce
- [S37] Gemini API 이용 가능 지역 — https://ai.google.dev/available_regions
