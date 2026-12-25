# 영어회화 튜터 앱 (Expo, iOS)

대상 기기: iPhone · iPad. (Android는 2026-12-24 결정으로 대상에서 제외. 코드는 Expo 크로스플랫폼 구조를 유지한다.)

## 개발 명령
준비: `cd app && npm install`. 앱 테스트는 이것만 있으면 된다(프록시 소스도 앱의 esbuild로 묶으므로 `proxy/`의 `npm install`은 필요 없다. 두 폴더의 zod 주 버전은 같게 유지한다).

| 목적 | 명령 |
|------|------|
| 단위·컴포넌트 테스트 | `npm test` (옵션 불필요. 제한 시간 30초와 시간대 Asia/Seoul은 jest 설정에 있다. 새 환경 확인은 `npm test -- --no-cache`) |
| 타입 검사 | `npm run typecheck` |
| 콘텐츠 검증 | `npm run validate:content` |
| 레슨 JSON 재생성 (21-lessons.md → content/) | `npx tsx scripts/build-lessons.ts` |
| JS 번들만 확인 (Xcode 불필요) | `npx expo export --platform ios --output-dir <임시 폴더>` |

## 환경변수
`cp .env.example .env` 후 값 입력 (`.env`는 커밋 금지, .gitignore 등록됨).
- `EXPO_PUBLIC_PROXY_URL`: 배포한 Cloudflare Worker 주소 (예: `https://eng-tutor-proxy.<계정>.workers.dev`)
- `EXPO_PUBLIC_APP_TOKEN`: 프록시 `APP_TOKEN` 시크릿과 같은 값. 비밀이 아니다(앱 번들에 들어감). Gemini 키는 **절대** 여기에 넣지 않는다.

## iOS 실기기 설치 (무료 Apple 계정, Personal Team)
전제: Mac에 Xcode 26.4+ 와 CocoaPods 설치, Xcode › Settings › Accounts 에 Apple 계정 로그인.
1. iPhone/iPad를 USB로 연결하고 "이 컴퓨터 신뢰". 기기에서 설정 › 개인정보 보호 및 보안 › **개발자 모드** 켜기 (재시동).
2. `cd app && npm install`
3. `npx expo prebuild --platform ios --clean` (ios/ 폴더 생성, .gitignore 대상)
4. `npx expo run:ios --device` → 기기 선택. 처음에 서명 오류가 나면 `ios/*.xcworkspace`를 Xcode로 열고 Signing & Capabilities › Team = 내 Personal Team 선택, Bundle Identifier가 충돌하면 `app.json`의 `ios.bundleIdentifier`를 고유하게 바꾼다.
5. 기기에서 설정 › 일반 › VPN 및 기기 관리 › 개발자 앱 신뢰.
6. 시뮬레이터: `npx expo run:ios` (음성 인식은 시뮬레이터에서 제한적 — 실기기로 확인).

### 7일 재설치 절차 (Personal Team 제한)
무료 계정으로 설치한 앱은 **7일 후 실행되지 않는다**. 같은 Mac에서 위 4번 `npx expo run:ios --device`를 다시 실행하면 재서명·재설치된다. 같은 bundle id로 덮어쓰기 설치하면 앱 데이터(SQLite 학습 기록)는 보통 유지된다 [가정 — TASK-047 #19에서 확인]. 앱을 **삭제**하면 기록도 지워진다.
또한 무료 계정은 동시에 설치 가능한 앱 수·주간 App ID 수에 제한이 있다.

## 프록시
`../proxy/README` 대신 `../loop/iter-01/40-dev-report.md` §3 참조 (`npx wrangler dev`, `wrangler secret put`).

## 실기기 점검
`tests/manual/device-checklist.md`
