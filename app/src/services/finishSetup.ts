// 첫 실행 마무리 (iter-05 §4.3): 레벨 → 튜토리얼을 보여 줄 차례 → 온보딩 끝 → 튜토리얼.
// 순서가 중요하다. 중간에 앱이 꺼지면 온보딩부터 다시 하므로 튜토리얼을 놓치지 않는다 (ADR-034).
import type { Level } from "../content/schema";
import { useSettingsStore } from "../state/settingsStore";
import type { AppServices } from "./context";

export async function finishSetup(s: AppServices, level: Level) {
  const { setLevel, update } = useSettingsStore.getState();
  await setLevel(s.repos.settings, level);
  await update(s.repos.settings, "tutorialPending", true);
  await update(s.repos.settings, "onboarded", true);
  s.nav.replace("/tutorial");
}
