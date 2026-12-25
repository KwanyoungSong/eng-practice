// ISS-048 네이티브 라이브러리 버전: Expo SDK 지정 버전과 다르면 iOS 네이티브 빌드가 실패한다.
// 둘 다 expo-router의 peer 의존성이라, package.json에 직접 적지 않으면 npm이 최신 버전을 설치한다.
import * as fs from "node:fs";
import * as path from "node:path";

const APP_DIR = path.resolve(__dirname, "../..");
const readJson = (p: string) => JSON.parse(fs.readFileSync(path.join(APP_DIR, p), "utf8"));

describe.each(["react-native-worklets", "react-native-reanimated"])("ISS-048 %s", (name) => {
  const expected: string = readJson("node_modules/expo/bundledNativeModules.json")[name];

  it("package.json이 SDK 지정 버전을 직접 선언한다 (expo install --check 대상)", () => {
    expect(expected).toMatch(/^\d+\.\d+\.\d+$/);
    expect(readJson("package.json").dependencies[name]).toBe(expected);
  });
  it("package-lock.json과 node_modules에 그 버전 하나만 있다", () => {
    const packages: Record<string, { version: string }> = readJson("package-lock.json").packages;
    const locked = Object.entries(packages).filter(([p]) => p.endsWith(`node_modules/${name}`));
    expect(locked.map(([p, v]) => [p, v.version])).toEqual([[`node_modules/${name}`, expected]]);
    expect(readJson(`node_modules/${name}/package.json`).version).toBe(expected);
  });
});
