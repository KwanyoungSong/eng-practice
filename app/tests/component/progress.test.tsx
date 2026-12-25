// TASK-044 S12 진도 / S13 대화 기록 상세
import "../helpers/window";
import React from "react";
import { fireEvent, screen } from "@testing-library/react-native";
import { ProgressScreen } from "../../src/screens/ProgressScreen";
import { ConversationDetailScreen } from "../../src/screens/ConversationDetailScreen";
import { makeServices, renderWith, resetStores } from "../helpers/services";
import { setWindow } from "../helpers/window";

beforeEach(() => { resetStores(); setWindow(390, 844); });

async function withOne() {
  const m = await makeServices();
  const r = m.s.repos;
  await r.progress.markCompleted("INT-TRV-01");
  await r.study.addSeconds("2026-12-23", 600);
  await r.study.addSeconds("2026-12-24", 300);
  const cid = await r.conversations.start("INT-TRV-01", "INT");
  await r.conversations.addUtterance(cid, { speaker: "ai", text: "Good evening, front desk." });
  await r.conversations.addUtterance(cid, { speaker: "user", text: "I want change room.", inputMode: "voice" });
  await r.conversations.end(cid, "user_end", 1, 0);
  await r.conversations.saveFeedback(cid, {
    result: "almost", criteria: [{ id: "C1", met: true, quote: "room 512" }], goodPoint: { quote: "", explanationKo: "잘했어요" },
    corrections: [{ original: "I want change room.", corrected: "I want to change rooms.", natural: "n", explanationKo: "to 필요" }], noCorrectionAlternative: null,
  });
  return { m, cid };
}

describe("S12 progress", () => {
  it("완료 1건 후 해당 칸 1/1, 다른 칸 0/1, 연속일·누적 시간", async () => {
    const { m } = await withOne();
    await renderWith(<ProgressScreen />, m.s);
    expect((await screen.findByTestId("pg-cell-INT-TRV")).props.children).toBe("1/1");
    expect(screen.getByTestId("pg-cell-INT-BIZ").props.children).toBe("0/1");
    expect(screen.getByTestId("pg-streak").props.children).toBe("연속 학습 2일");
    expect(screen.getByTestId("pg-total").props.children).toBe("누적 15분");
  });
  it("최근 대화 탭 → 상세로 이동", async () => {
    const { m, cid } = await withOne();
    await renderWith(<ProgressScreen />, m.s);
    await fireEvent.press(await screen.findByTestId(`pg-conv-${cid}`));
    expect(m.nav.push).toHaveBeenCalledWith(`/progress/conversation/${cid}`);
  });
  it("대화 없음", async () => {
    const m = await makeServices();
    await renderWith(<ProgressScreen />, m.s);
    expect(await screen.findByTestId("pg-none")).toBeTruthy();
  });
});

describe("S13 conversation detail", () => {
  it("자막·피드백 표시 (태블릿 2칸 포함)", async () => {
    const { m, cid } = await withOne();
    setWindow(1180, 820);
    await renderWith(<ConversationDetailScreen conversationId={cid} />, m.s);
    expect((await screen.findByTestId("cd-utt-1")).props.children).toBe("나: I want change room.");
    expect(screen.getByTestId("cd-result").props.children).toBe("거의 성공");
    expect(screen.getByText("고친 문장: I want to change rooms.")).toBeTruthy();
    expect(screen.getByTestId("layout-tablet")).toBeTruthy();
  });
});

describe("S12·S13 — iter-02 TASK-061·065", () => {
  it("S12: 복습 카드 보기 (N장) → /review/cards, 0장이어도 표시", async () => {
    const { m } = await withOne();
    await renderWith(<ProgressScreen />, m.s);
    await fireEvent.press(await screen.findByText("복습 카드 보기 (0장)"));
    expect(m.nav.push).toHaveBeenCalledWith("/review/cards");
  });
  it("S13: 뜻이 있으면 표시, 없으면 줄 자체가 없음", async () => {
    const { m, cid } = await withOne();
    const c = { original: "a b c", corrected: "d", natural: "e", explanationKo: "설명" };
    await m.s.repos.conversations.saveFeedback(cid, { result: "almost", criteria: [], goodPoint: { quote: "", explanationKo: "잘했어요" }, corrections: [{ ...c, meaningKo: "방을 바꾸고 싶어요" }, c], noCorrectionAlternative: null });
    await renderWith(<ConversationDetailScreen conversationId={cid} />, m.s);
    expect((await screen.findByTestId("cd-meaning-0")).props.children).toBe("뜻: 방을 바꾸고 싶어요");
    expect(screen.queryByTestId("cd-meaning-1")).toBeNull();
    expect(screen.getAllByText("설명: 설명")).toHaveLength(2); // koreanHelp 켜짐
  });
  it("S13: koreanHelp 끔 → 항목별 버튼으로 표시", async () => {
    const { m, cid } = await withOne();
    await m.s.repos.settings.setLevel("ADV");
    await renderWith(<ConversationDetailScreen conversationId={cid} />, m.s);
    await fireEvent.press(await screen.findByTestId("cd-ko-0"));
    expect(screen.getByText("설명: to 필요")).toBeTruthy();
    expect(screen.queryByText("잘했어요")).toBeNull();
    await fireEvent.press(screen.getByTestId("cd-ko-good"));
    expect(screen.getByText("잘했어요")).toBeTruthy();
  });
});
