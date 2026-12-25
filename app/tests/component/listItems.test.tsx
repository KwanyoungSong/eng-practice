// TASK-063 목록 항목 터치 높이·중첩 ScrollView (iter-02 §4.5, ISS-020)
import "../helpers/window";
import React from "react";
import { StyleSheet } from "react-native";
import { act, fireEvent, screen } from "@testing-library/react-native";
import { ShadowScreen } from "../../src/screens/ShadowScreen";
import { FeedbackScreen } from "../../src/screens/FeedbackScreen";
import { ReviewScreen } from "../../src/screens/ReviewScreen";
import { ReviewCardsScreen } from "../../src/screens/ReviewCardsScreen";
import { ProgressScreen } from "../../src/screens/ProgressScreen";
import { ConversationDetailScreen } from "../../src/screens/ConversationDetailScreen";
import { SettingsScreen } from "../../src/screens/SettingsScreen";
import { makeServices, renderWith, resetStores } from "../helpers/services";
import { setWindow } from "../helpers/window";
import { useLessonSession } from "../../src/state/lessonSession";

beforeEach(() => { resetStores(); setWindow(1180, 820); });
const minHeight = (id: string | RegExp) => (StyleSheet.flatten(screen.getByTestId(id).props.style) as any).minHeight;
const scrolls = () => (screen as any).container.queryAll((n: any) => n.type === "RCTScrollView").length;
const correction = { original: "I want room.", corrected: "a", natural: "b", meaningKo: "뜻", explanationKo: "설명" };
const feedback = { result: "almost" as const, criteria: [], goodPoint: { quote: "", explanationKo: "x" }, corrections: [correction, correction], noCorrectionAlternative: null };

async function seeded() {
  const m = await makeServices({ today: () => "2026-12-25" });
  await m.s.repos.settings.setLevel("INT");
  await m.s.repos.reviews.create({ frontKo: "뜻 A", contextKo: "c", backEn: "Hello.", sourceType: "shadowing", sourceLessonId: "INT-TRV-01" }, "2026-12-24");
  await m.s.repos.reviews.create({ frontKo: "뜻 B", contextKo: "c", backEn: "Goodbye.", sourceType: "shadowing", sourceLessonId: "INT-TRV-01" }, "2026-12-24");
  const cid = await m.s.repos.conversations.start("INT-TRV-01", "INT");
  await m.s.repos.conversations.end(cid, "user_end", 1, 0);
  await m.s.repos.conversations.saveFeedback(cid, feedback);
  useLessonSession.getState().start("INT-TRV-01", 1);
  return { m, cid };
}

it("목록 항목 최소 높이 ≥ 44 (S07·S09·S11·S12·S14)", async () => {
  const { m, cid } = await seeded();
  const [card] = await m.s.repos.reviews.all();
  useLessonSession.getState().setFeedback(feedback);
  const cases: [React.ReactElement, string][] = [
    [<ShadowScreen lessonId="INT-TRV-01" />, "shadow-item-0"],
    [<FeedbackScreen lessonId="INT-TRV-01" />, "fb-corr-item-0"],
    [<ReviewCardsScreen />, `card-open-${card.id}`],
    [<ProgressScreen />, `pg-conv-${cid}`],
    [<SettingsScreen />, "set-voice-v1"],
  ];
  for (const [ui, id] of cases) {
    await renderWith(ui, m.s);
    await screen.findByTestId(id);
    expect([id, minHeight(id) >= 44]).toEqual([id, true]);
    await screen.unmount();
  }
});
it("S10 태블릿 목록은 표시용: 버튼 역할 없음, 현재 항목만 굵게", async () => {
  const { m } = await seeded();
  await renderWith(<ReviewScreen />, m.s);
  const row = await screen.findByTestId("review-row-0");
  expect(row.props.accessibilityRole).toBeUndefined();
  expect(row.props.onClick).toBeUndefined();
  expect(screen.queryAllByRole("button").some((b: any) => /뜻 [AB]/.test(b.props.accessibilityLabel ?? ""))).toBe(false);
  const weight = (t: string) => (StyleSheet.flatten(screen.getAllByText(t)[0].props.style) as any).fontWeight;
  expect([weight("1. 뜻 A"), weight("2. 뜻 B")]).toEqual(["700", "400"]);
});
it("S13·S14: 폰은 ScrollView 1개, 태블릿은 칸마다 1개", async () => {
  const { m, cid } = await seeded();
  for (const [w, h, n] of [[390, 844, 1], [1180, 820, 2]] as const) {
    setWindow(w, h);
    await renderWith(<SettingsScreen />, m.s);
    await screen.findByTestId("set-voice-v1");
    expect(scrolls()).toBe(n);
    await screen.unmount();
    await renderWith(<ConversationDetailScreen conversationId={cid} />, m.s);
    await screen.findByTestId("cd-feedback");
    expect(scrolls()).toBe(n);
    await screen.unmount();
  }
});
it("ListItem은 눌러서 선택된다 (S11 태블릿 상세)", async () => {
  const { m } = await seeded();
  const [card] = await m.s.repos.reviews.all();
  await renderWith(<ReviewCardsScreen />, m.s);
  await fireEvent.press(await screen.findByTestId(`card-open-${card.id}`));
  await act(async () => {});
  expect(screen.getByTestId(`card-open-${card.id}`).props.accessibilityState.selected).toBe(true);
  expect(screen.getByText(card.frontKo)).toBeTruthy();
});
