// ISS-047 (iter-04 TASK-084): 앱 테스트는 프록시 소스를 앱의 zod 로 실행한다 (tests/helpers/proxy.ts). 주 버전이 다르면 결과를 믿을 수 없다.
import * as fs from "node:fs";
import * as path from "node:path";

const ROOT = path.resolve(__dirname, "../../..");
/** package.json 만 읽는다 → proxy/node_modules 가 없어도 동작한다 */
const zodMajor = (dir: string) => /^[~^]?(\d+)\./.exec(JSON.parse(fs.readFileSync(path.join(ROOT, dir, "package.json"), "utf8")).dependencies.zod)?.[1];

it("app 과 proxy 의 zod 주 버전이 같다", () => {
  expect(zodMajor("app")).toMatch(/^\d+$/);
  expect(zodMajor("proxy")).toBe(zodMajor("app"));
});
