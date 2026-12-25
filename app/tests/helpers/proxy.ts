// 프록시 소스를 앱의 esbuild 로 묶어 테스트에서 그대로 실행한다 (iter-03 ADR-024).
// app/ 의 npm install 만 있으면 된다. zod 도 app/node_modules 것을 쓰므로 두 폴더의 주 버전이 같아야 한다.
import { execFileSync } from "node:child_process";
import * as path from "node:path";

const APP = path.resolve(__dirname, "../..");
const PROXY = path.resolve(APP, "../proxy");

export function loadProxy(): any {
  const modules = path.join(APP, "node_modules");
  const entry = 'export * from "./src/router"; export * from "./src/providers/fake"; export { MAX_USER_TEXT } from "./src/validate";';
  const js = execFileSync(path.join(modules, ".bin/esbuild"), ["--bundle", "--format=cjs", "--platform=neutral", "--main-fields=module,main", "--loader=ts"], {
    cwd: PROXY, input: entry, encoding: "utf8", maxBuffer: 1e8, env: { ...process.env, NODE_PATH: modules },
  });
  const mod = { exports: {} as any };
  new Function("module", "exports", js)(mod, mod.exports);
  return mod.exports;
}
