// TASK-043 S10 복습 세션 / S11 카드 목록
import React from "react";
import { act, fireEvent, screen } from "@testing-library/react-native";
import { ReviewScreen } from "../../src/screens/ReviewScreen";
import { ReviewCardsScreen } from "../../src/screens/ReviewCardsScreen";
import { makeServices, renderWith, resetStores } from "../helpers/services";

beforeEach(resetStores);
const mkCard = (en: string, ko: string) => ({ frontKo: ko, contextKo: "호텔", backEn: en, sourceType: "shadowing" as const, sourceLessonId: "INT-TRV-01" });

async function withCards(today = "2026-12-25") {
  const m = await makeServices({ today: () => today });
  await m.s.repos.settings.setLevel("INT");
  await m.s.repos.reviews.create(mkCard("Can I pay by card?", "카드로 계산해도 되나요?"), "2026-12-24");
  await m.s.repos.reviews.create(mkCard("For here, please.", "먹고 갈게요."), "2026-12-24");
  await m.s.repos.reviews.create(mkCard("That's all, thanks.", "그거면 돼요."), "2026-12-24");
  return m;
}

describe("S10 review", () => {
  it("카드 3장 순서 진행, 성공→3일 뒤 / 실패→내일, 끝나면 뒤로", async () => {
    const m = await withCards();
    await renderWith(<ReviewScreen />, m.s);
    const answers = ["can I pay by card", "for", "that's all thanks"];
    const expected = ["2026-12-28", "2026-12-26", "2026-12-28"];
    const fronts = ["카드로 계산해도 되나요?", "먹고 갈게요.", "그거면 돼요."];
    for (let i = 0; i < 3; i++) {
      expect((await screen.findByTestId("review-front")).props.children).toBe(fronts[i]);
      await act(async () => {});
      await fireEvent.press(screen.getByTestId("review-speak"));
      await act(async () => m.stt.say(answers[i]));
      expect(screen.getByTestId("review-next-date").props.children).toBe(`다음 복습일: ${expected[i]}`);
      await fireEvent.press(screen.getByTestId("review-next"));
    }
    expect(m.nav.back).toHaveBeenCalled();
    expect((await m.s.repos.reviews.due("2026-12-25"))).toHaveLength(0);
  });
  it("들어 보기 = 뒷면 TTS", async () => {
    const m = await withCards();
    await renderWith(<ReviewScreen />, m.s);
    await fireEvent.press(await screen.findByTestId("review-listen"));
    expect(m.tts.spoken[0].text).toBe("Can I pay by card?");
  });
  it("루틴에서 왔고 카드 0개면 끝 → 듣기", async () => {
    const m = await makeServices();
    await renderWith(<ReviewScreen from="routine" lessonId="INT-TRV-01" />, m.s);
    await fireEvent.press(await screen.findByTestId("review-finish"));
    expect(m.nav.replace).toHaveBeenCalledWith("/lesson/INT-TRV-01/listen");
  });
});

describe("S11 cards", () => {
  it("목록 표시, 삭제 확인 후 목록에서 제거", async () => {
    const m = await withCards();
    await renderWith(<ReviewCardsScreen />, m.s);
    const cards = await m.s.repos.reviews.all();
    expect(await screen.findByTestId(`card-${cards[0].id}`)).toBeTruthy();
    await fireEvent.press(screen.getByTestId(`card-delete-${cards[0].id}`));
    expect(screen.getByText("이 카드를 삭제할까요?")).toBeTruthy();
    await fireEvent.press(screen.getByTestId(`card-confirm-${cards[0].id}`));
    expect(screen.queryByTestId(`card-${cards[0].id}`)).toBeNull();
    expect(await m.s.repos.reviews.all()).toHaveLength(2);
  });
});
