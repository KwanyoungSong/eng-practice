# 다음 세션 시작 안내 (NEXT_SESSION)

> 마지막 기록: 2026-12-25 · 제품 코드 기준: iter-05 [4] 개발 커밋
> 상세 상태는 항상 `loop/STATUS.md`가 기준이다. 이 문서는 "어디서 어떻게 이어 갈지"만 요약한다.

## 1. 지금 위치
- **반복:** iter-05 [4] 개발까지 완료 (TASK 17/18, TASK-102 부분 완료 → ISS-071)
- **다음 차례:** **tester ([5] 테스트)** → `loop/iter-05/50-test-report.md`
- **멈춘 지점:** 2026-12-26 01:05, 사람 요청으로 [5] 테스트를 중간에 멈춤. 보고서는 없고 결과도 남지 않았으므로 테스트를 새로 실행한다
- **작성 중인 테스트 (커밋함):** `app/tests/component/tester-iter05.test.tsx`, `app/tests/unit/tester-iter05.test.ts`, `proxy/tests/tester-iter05.test.ts`. 멈춘 tester가 쓴 것으로 미완성일 수 있다. 53건 중 47건 통과, 6건 실패(다른 억양 음성 고르기 2, S09 권한 거부 버튼 1, ISS-072 3). 실패가 제품 결함인지는 아직 판정하지 않았다. 새 tester가 읽고 이어 쓴다
- **테스트 선행 조건:** 완료 (2026-12-26). 프록시 배포, iPhone·iPad 앱 재설치. 두 기기에서 앱이 열리는지는 사람 확인 필요
- **재개:** `/next auto`. 사람이 게이트 B까지 자동 진행과 단계마다 커밋·push를 요청함

## 2. 재개 방법
```
cd ~/aiproject/eng-practice
git pull            # 다른 기기에서 작업했을 때만
claude
```
1. 커밋되지 않은 변경이 있는지 `git status`로 확인한다.
2. 다음 차례가 사람이면 `/gate`로 결정을 기록한다. 예: `/gate B 진행 <코멘트>`
3. `/next`로 한 단계씩, 또는 `/next auto`로 다음 사람 게이트까지 진행한다.
4. 단계 도중에 세션이 끊겼으면 `loop/STATUS.md`의 다음 차례와 `loop/iter-NN/`의 산출물을 비교한다. 산출물이 없으면 그 단계의 에이전트를 다시 실행한다.

## 3. iter-04 결과
| 종료 조건 | 결과 |
|------|------|
| S1 = 0, S2 = 0 | 미충족 — S2 ISS-011 1건. 시뮬레이터에서는 정상, 실기기 M-23·24 확인 대기 |
| TASK 100% | 미충족 — 신규 13/13 완료, 이월 10건 (게이트 B에서 3건 완료 인정 → 7건 남음) |
| 자동 테스트 100% | **경계선** — tester 799/799. 판정 때 앱 테스트 7회 중 1회에서 1건 실패(시간 측정 테스트의 흔들림, ISS-039 다시 엶) |
| 리뷰 완료, ISS 분류 | 충족 |
| 3회 재발 없음 | 충족 (최대 2회, ISS-039) |

- 해결 확정 11건: ISS-040~047, 050, 051, 057. 이 중 042·043·051은 실기기 확인(M-34·32·35)이 남음
- 실제 AI·배포본 점검은 6항목 중 3개 통과. 실제 AI가 대화 중 교정을 자주 빠뜨림 (ISS-062)

### iter-05 범위 (게이트 B에서 확정, 상세는 `loop/STATUS.md`)
| 우선순위 | ISS |
|--------|-----|
| P0 (S2) | 011 (실기기 확인만 남음), 070 |
| P1 (S3) | 062, 066, 056, 069, 054, 055, 059, 060, 061, 014, 033 |
| P2 (S4) | 063, 064, 065, 052, 058, 053, 067, 068, 039 |

- 사람 요청 4건: 059 튜토리얼, 060 마이크 아이콘, 061 자연스러운 AI 음성, 069 대화 간격
- 보류: ISS-022, ISS-023 (사람 동의 2026-12-25)

## 4. 사람이 할 일 / 답할 것
**답할 것** ([3] 설계 전에 답하면 설계에 반영됨)
- [ ] **ISS-070:** iPad 무음 모드를 끈 뒤 "원어민 듣기"와 "내 목소리 듣기"가 모두 들리는지. iter-05에 넣는 것은 orchestrator 결정이라 사람이 바꿀 수 있음
- [ ] **ISS-061:** "Nathan(고품질)" 음성이 앱 목록에 보이는지, 들은 느낌, 기기 종류
- [x] 게이트 A: PRD r3·r4 승인 (기본값 D5~D11)

**실기기 확인** (지금 설치된 앱이 iter-04 코드라 바로 가능)
- [ ] **M-23·24** 먼저 (ISS-011, [3] 설계가 끝나기 전에), 그다음 M-27·28 (ISS-014), M-13 (ISS-033)
- [ ] 나머지 수동 항목. 전체 35항목 중 32개가 사람 확인 대기. 방법은 `app/tests/manual/device-checklist.md`, 기록 칸은 `loop/iter-04/50-test-report.md` §5

**환경**
- [x] Xcode, 시뮬레이터, CocoaPods, 서명, iPhone 15·iPad Air 11(M3) 연결, Gemini 키, Cloudflare 배포, `app/.env`
- [ ] **2027-01-01 이후 앱 다시 설치:** 무료 계정 프로파일이 만료됨. 앱을 지우지 말고 덮어써야 학습 기록이 남는다

## 5. 환경 사실 (이 Mac)
- Intel x86_64, macOS 26.5.2
- **Xcode 27 이상은 실행되지 않는다** (Apple silicon 전용). 26.6을 유지하고 App Store에서 업데이트하지 않는다.
- Apple 지원 표에서 Xcode 26.6의 배포 대상은 iOS 26.5까지다. 기기는 27.3.1이지만 iPhone 15의 연결과 개발용 디스크 이미지(DDI)는 Xcode 26.6에서 정상으로 확인했다. 앱 설치와 실행도 성공했다. iPad Air 11(M3, iPadOS 27.3.1)도 같다 (2026-12-25).
- **기기에 다시 설치:** `cd app && npx expo run:ios --device --configuration Release`. 절차는 `app/README.md`. 이번 iPad 설치는 이 명령 대신 `xcodebuild`(자동 서명) + `xcrun devicectl`로 했고 빌드에 약 7분 걸렸다. `run:ios` 명령 자체는 아직 실행해 보지 않았다.
- **개발자 모드 메뉴가 안 보일 때:** iPad를 Mac에 연결·신뢰한 뒤 설정 앱을 다시 연다. 처음 설치한 앱은 설정 › 일반 › VPN 및 기기 관리에서 신뢰해야 열린다.
- **설치된 앱:** 2026-12-26 00:54에 커밋 `cdde593`으로 만든 Release 앱 (iPhone 15, iPad Air 11). 빌드: `xcodebuild -workspace app.xcworkspace -scheme app -configuration Release -destination generic/platform=iOS -allowProvisioningUpdates DEVELOPMENT_TEAM=9426C224PP`, 설치: `xcrun devicectl device install app`
- **프록시:** Cloudflare Workers에 배포됨. 주소는 `loop/STATUS.md` "환경 준비"에 있다. 배포 명령: `cd proxy && npx wrangler deploy --secrets-file .dev.vars`
- **프록시 위치:** `proxy/wrangler.toml`의 도쿄 위치 설정을 지우지 않는다. 홍콩에서 실행되면 Gemini 호출이 계속 실패한다 (ISS-057).
- **모델:** 대화 `gemini-3.5-flash-lite`, 피드백 `gemini-flash-lite-latest`(지금은 같은 모델을 가리킴, ISS-071). 분당 요청 한도가 있어 측정할 때 간격을 둔다. 가끔 503·시간 초과가 난다
- Node v26.15.1 / npm: `~/.local/node`에 설치, `~/.local/bin`에 링크
- Homebrew로는 CocoaPods를 설치하지 않는다 (CLT가 2021년 버전이고 rust·llvm을 직접 컴파일하려 함). `~/.zshrc`도 root 소유라 수정 불가
- Gemini CLI는 사용하지 않음 → 프레임워크는 Claude Code 단독
- Android는 2026-12-24 범위 제외 (크로스플랫폼 구조는 유지)

## 6. 작업할 때 주의할 점
- **앱 테스트 명령:** `cd app && npm test` (제한 시간과 시간대는 jest 설정에 있음). `proxy/`에서도 `npm install`이 되어 있어야 한다.
- 캐시 없는 실행이나 부하가 있을 때는 시간을 재는 테스트가 가끔 실패한다 (ISS-039).
- **배포 순서:** 프록시 먼저, 앱 나중. 옛 프록시는 앱의 새 요청을 400으로 거부한다.
- 설계는 iter-04 → iter-03 → iter-02 → iter-01(r2) 순으로 읽는다. 다르면 최신이 우선한다.
- `eval:live`는 맞는 응답을 실패로 세기도 한다 (ISS-063). 고치기 전에는 결과를 판정 기준으로 쓰지 않는다. 실행하면 Gemini 무료 한도를 쓴다.
- tester·reviewer 전후로 `app/`·`proxy/`의 파일 해시를 비교해 제품 코드가 바뀌지 않았는지 확인한다.
- 커밋 전 비밀키 검사를 하고, 일치가 있으면 커밋을 멈춘다. `proxy/.dev.vars`와 `app/.env`는 내용을 출력하지 않는다.

## 7. 진행 이력 요약
| 단계 | 결과 |
|------|------|
| 프레임워크 | 프롬프트 표준 9블록, 에이전트 7개, closed-loop 워크플로, 템플릿 7종 |
| iter-01 | 리서치·PRD(REQ 27개, MVP 19)·설계·개발. 자동 345/356(96.9%). 게이트 B 이월 승인 |
| iter-02 | TASK 21개, ISS 19건 해결. 자동 547/552(99.1%). 게이트 B 이월 승인 |
| iter-03 | TASK 14개, ISS 13건 해결, 신규 ISS-039~051. 판정 뒤 ISS-048·049 수정. 자동 666/671(99.3%). 게이트 B 이월 승인 |
| iter-04 | TASK 13개, ISS 11건 해결, 신규 ISS-052~068. 실제 AI·배포본으로 처음 확인. 자동 799/799(판정 재실행에서 1건 흔들림). 게이트 B 이월 승인 |
| iter-05 | 준비와 [2] 기획(PRD r3: 튜토리얼 REQ-028, 마이크 아이콘, 기기 고음질 음성, 교정 비율, r4: 대화 간격) 승인. 진행 중 |
