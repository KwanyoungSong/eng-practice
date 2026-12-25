import { defineConfig } from "vitest/config";
import { cloudflareTest } from "@cloudflare/vitest-plugin";

export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: "./wrangler.toml" },
      miniflare: {
        bindings: { GEMINI_API_KEY: "test-key-not-real", APP_TOKEN: "test-app-token" },
      },
    }),
  ],
  // 경우의 수가 많은 성질 테스트(약 9천 번)가 컴퓨터가 바쁠 때 기본 5초 제한에 걸리지 않게 한다. 걸린 시간은 판정에 쓰지 않는다 (iter-05 ADR-040)
  test: { include: ["tests/**/*.test.ts"], testTimeout: 60_000 },
});
