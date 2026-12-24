// TASK-031 공통 UI
import React from "react";
import { Text } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { setWindow } from "../helpers/window";
import { layoutFor, TwoPane, useLayout, VerdictBadge } from "../../src/components/ui";

function Probe() {
  const l = useLayout();
  return <TwoPane layout={l} left={<Text>L</Text>} right={<Text>R</Text>} />;
}

describe("ui", () => {
  it("layoutFor: 짧은 변 599 → phone, 600 → tablet (가로·세로 무관)", () => {
    expect(layoutFor(599, 900)).toBe("phone");
    expect(layoutFor(600, 900)).toBe("tablet");
    expect(layoutFor(1024, 600)).toBe("tablet");
    expect(layoutFor(900, 599)).toBe("phone");
  });
  it("useLayout + TwoPane: width 599/600 전환", async () => {
    setWindow(599, 800);
    const r = await render(<Probe />);
    expect(screen.getByTestId("layout-phone")).toBeTruthy();
    setWindow(600, 800);
    await r.rerender(<Probe />);
    expect(screen.getByTestId("layout-tablet")).toBeTruthy();
  });
  it.each([
    ["pass", "통과"],
    ["almost", "다시 해 보기 권장"],
    ["retry", "다시 해 보기"],
  ] as const)("VerdictBadge %s 는 글자 '%s' 표시", async (v, label) => {
    await render(<VerdictBadge verdict={v} score={75} />);
    expect(screen.getByText(`${label} · 일치율 75%`)).toBeTruthy();
  });
});
