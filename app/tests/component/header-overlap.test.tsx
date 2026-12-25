// ISS-049 본문이 헤더 아래에 깔리지 않음 — 실제 라우트(src/app)를 렌더해 네이티브 헤더에 넘기는 값을 본다.
// iOS 26 이상(Liquid Glass)에서는 expo-router의 headerTransparent 기본값이 true라서 본문이 헤더 뒤로 들어간다.
// jest에서는 Liquid Glass가 꺼져 있어 그대로 두면 결함이 재현되지 않으므로 켠 상태로 만든다.
// 실제 배치(겹침·탭)는 jest로 볼 수 없어 시뮬레이터에서 확인한다.
import "../helpers/window";
import { act } from "@testing-library/react-native";
import { renderRouter, screen } from "expo-router/testing-library";
import { openAppDb } from "../../src/data/db";
import { openRepos } from "../../src/data/repos";
import { resetDbs } from "../helpers/db";
import { resetStores } from "../helpers/services";
import { setWindow } from "../helpers/window";

jest.mock("expo-glass-effect", () => ({
  ...jest.requireActual("expo-glass-effect"),
  isLiquidGlassAvailable: () => true,
}));

const ROUTES = [
  "/", "/onboarding", "/diagnosis", "/level", "/tutorial", "/tutorial?from=settings", "/settings", "/review", "/review/cards", "/progress", "/progress/conversation/x",
  "/lesson/INT-TRV-01", "/lesson/INT-TRV-01/listen", "/lesson/INT-TRV-01/shadow",
  "/lesson/INT-TRV-01/roleplay", "/lesson/INT-TRV-01/feedback", "/lesson/INT-TRV-01/done",
];

describe.each([["폰", 390, 844], ["태블릿", 820, 1180]] as const)("ISS-049 헤더 (%s)", (_name, w, h) => {
  beforeEach(async () => {
    resetDbs();
    resetStores();
    setWindow(w, h);
    const repos = await openRepos(await openAppDb());
    await repos.settings.setLevel("INT");
    await repos.settings.set("onboarded", true);
  });
  it.each(ROUTES)("%s: 보이는 헤더가 모두 불투명", async (url) => {
    await renderRouter("./src/app", { initialUrl: url });
    await act(async () => {});
    const shown = (screen as any).container.queryAll((n: any) => n.type === "RNSScreenStackHeaderConfig").filter((n: any) => !n.props.hidden);
    expect(shown.length).toBeGreaterThan(0);
    for (const n of shown) expect({ title: n.props.title, translucent: n.props.translucent }).toEqual({ title: n.props.title, translucent: false });
  });
});
