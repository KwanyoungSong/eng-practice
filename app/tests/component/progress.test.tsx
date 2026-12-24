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
