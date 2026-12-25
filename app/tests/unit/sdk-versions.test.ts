// ISS-050 (iter-04 TASK-083) Expo SDK 지정 버전: 간접 의존성까지 포함해 설치된 모든 모듈을 본다.
// package.json에 없는 모듈은 `expo install --check`에 걸리지 않아 ISS-048·050이 생겼다.
import * as fs from "node:fs";
import * as path from "node:path";

const readJson = (p: string) => JSON.parse(fs.readFileSync(path.resolve(__dirname, "../..", p), "utf8"));
const bundled: Record<string, string> = readJson("node_modules/expo/bundledNativeModules.json");
const packages: Record<string, { version: string }> = readJson("package-lock.json").packages;

/** 지정 범위는 정확한 버전 또는 `~`뿐이다. 그 밖의 표기는 모르는 것이므로 실패로 본다 */
function satisfies(version: string, range: string): boolean {
  const m = /^(~?)(\d+)\.(\d+)\.(\d+)$/.exec(range);
  if (!m) return false;
  if (!m[1]) return version === range;
  const v = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  return !!v && v[1] === m[2] && v[2] === m[3] && Number(v[3]) >= Number(m[4]);
}

const installed = Object.entries(packages)
  .map(([p, v]) => ({ path: p, name: p.split("node_modules/").pop()!, version: v.version }))
  .filter((x) => x.name in bundled);

describe("ISS-050 SDK 지정 버전", () => {
  it("satisfies: 정확한 버전과 ~ 범위", () => {
    expect(satisfies("3.3.0", "~3.3.0")).toBe(true);
    expect(satisfies("3.3.4", "~3.3.1")).toBe(true);
    expect(satisfies("3.3.0", "~3.3.1")).toBe(false);
    expect(satisfies("3.5.2", "~3.3.0")).toBe(false);
    expect(satisfies("4.7.1", "4.7.1")).toBe(true);
    expect(satisfies("4.7.2", "4.7.1")).toBe(false);
    expect(satisfies("1.0.0", "^1.0.0")).toBe(false);
  });
  it("잠금 파일에 설치된 모든 모듈이 지정 범위 안에 있다 (중첩 설치 포함)", () => {
    expect(installed.length).toBeGreaterThan(10);
    expect(installed.filter((x) => !satisfies(x.version, bundled[x.name])).map((x) => `${x.path}@${x.version} (지정 ${bundled[x.name]})`)).toEqual([]);
  });
  it("react-native-gesture-handler를 직접 선언한다 (expo install --check 대상)", () => {
    expect(readJson("package.json").dependencies["react-native-gesture-handler"]).toBe(bundled["react-native-gesture-handler"]);
  });
});
