// 30-design §4 라우트 표의 모든 경로에 라우트 파일이 있고 컴포넌트를 default export 하는지
import fs from "node:fs";
import path from "node:path";

const APP = path.join(__dirname, "../../src/app");
const ROUTES = [
  "_layout.tsx", "index.tsx", "onboarding.tsx", "diagnosis.tsx", "level.tsx", "settings.tsx", "tutorial.tsx",
  "lesson/[id]/_layout.tsx", "lesson/[id]/index.tsx", "lesson/[id]/listen.tsx", "lesson/[id]/shadow.tsx",
  "lesson/[id]/roleplay.tsx", "lesson/[id]/feedback.tsx", "lesson/[id]/done.tsx",
  "review/index.tsx", "review/cards.tsx", "progress/index.tsx", "progress/conversation/[cid].tsx",
];

it.each(ROUTES)("%s", (r) => {
  expect(fs.existsSync(path.join(APP, r))).toBe(true);
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const mod = require(path.join(APP, r));
  expect(typeof mod.default).toBe("function");
});
