// iter-04 TASK-088 마이크 3상태(S07·S10) / TASK-089 S09 다시 말해 보기의 표시·버튼 / TASK-091 S09의 뜻 판정
import "../helpers/window";
import React from "react";
import { act, fireEvent, screen } from "@testing-library/react-native";
import { FeedbackScreen } from "../../src/screens/FeedbackScreen";
import { ReviewScreen } from "../../src/screens/ReviewScreen";
import { ShadowScreen } from "../../src/screens/ShadowScreen";
import { useConversationSession } from "../../src/state/conversationSession";
import { useLessonSession } from "../../src/state/lessonSession";
import { makeServices, renderWith, resetStores } from "../helpers/services";
import { setWindow } from "../helpers/window";

const ID = "INT-TRV-01";
beforeEach(() => { resetStores(); setWindow(390, 844); });
const L = () => useLessonSession.getState();
const press = (id: string) => fireEvent.press(screen.getByTestId(id));
const has = (id: string) => !!screen.queryByTestId(id);
const text = (id: string) => screen.getByTestId(id).props.children;
const deferred = () => { let resolve!: (v: any) => void; const p = new Promise<any>((r) => (resolve = r)); return { p, resolve }; };
const boom = async () => { throw new Error("native"); };
type M = Awaited<ReturnType<typeof makeServices>>;

describe.each([["S07", "shadow-record", "말하기"], ["S10", "review-speak", "말하기"]])("TASK-088 %s 마이크 확인", (which, btn, label) => {
  async function open(prepare: (m: M) => void = () => {}) {
    const m = await makeServices({ today: () => "2026-12-25" });
    await m.s.repos.settings.setLevel("INT");
    L().start(ID, 1);
    for (const en of ["For here, please.", "Can I pay by card?"]) await m.s.repos.reviews.create({ frontKo: "앞", contextKo: "호텔", backEn: en, sourceType: "shadowing", sourceLessonId: ID }, "2026-12-24");
    prepare(m);
    await renderWith(which === "S07" ? <ShadowScreen lessonId={ID} /> : <ReviewScreen />, m.s);
    await screen.findByTestId(btn);
    await act(async () => {});
    return m;
  }
  const b = () => screen.getByTestId(btn).props;
  const checking = { accessibilityLabel: "마이크 확인 중", accessibilityState: { disabled: true, busy: true } };
  const ready = { accessibilityLabel: label, accessibilityState: { disabled: false } };
  const blocked = { accessibilityLabel: "마이크를 쓸 수 없음", accessibilityState: { disabled: false } };

  it("확인 중에는 비활성과 '마이크 확인 중…', 끝나면 바로 듣기", async () => {
    const d = deferred();
    const m = await open((x) => (x.stt.permission = () => d.p));
    expect(b()).toMatchObject(checking);
    expect(text(`${btn}-status`)).toBe("마이크 확인 중…");
    await press(btn);
    expect(m.stt.listening).toBe(false);
    await act(async () => d.resolve("granted"));
    expect(b()).toMatchObject(ready);
    expect(m.stt.listening).toBe(false); // 비활성일 때 누른 것은 이어지지 않는다
    await press(btn);
    expect(m.stt.listening).toBe(true);
  });
  it("진입 때 실패하면 안내 없음 → 누르면 다시 확인해 듣기 시작", async () => {
    const granted = async () => "granted" as const;
    const m = await open((x) => (x.stt.permission = boom));
    expect(screen.queryByTestId(/^mic-modal-/)).toBeNull();
    expect(b()).toMatchObject(blocked);
    m.stt.permission = granted;
    await press(btn);
    await act(async () => {});
    expect(m.stt.listening).toBe(true);
    if (which === "S07") expect(m.stt.options).toMatchObject({ persist: true }); // 방금 확인한 값
  });
  it("다시 확인해도 실패 → CHECK_FAILED 안내(닫기만), 닫고 다시 누르면 또 확인", async () => {
    const m = await open((x) => (x.stt.capabilities = boom));
    await press(btn);
    await act(async () => {});
    expect(has("mic-modal-CHECK_FAILED")).toBe(true);
    expect(screen.getByText("마이크를 확인하지 못했어요")).toBeTruthy();
    expect(screen.queryByText("설정 열기")).toBeNull();
    expect(screen.queryByText("텍스트로 계속")).toBeNull();
    await fireEvent.press(screen.getByText("닫기"));
    expect(has("mic-modal-CHECK_FAILED")).toBe(false);
    expect(m.stt.listening).toBe(false);
    m.stt.capabilities = async () => m.stt.caps;
    await press(btn);
    await act(async () => {});
    expect(m.stt.listening).toBe(true);
  });
  it("권한 안내를 닫고 → 거부된 채 누르면 다시 안내, 권한을 켠 뒤 누르면 듣기", async () => {
    const m = await open((x) => (x.stt.perm = "denied"));
    expect(has("mic-modal-PERMISSION_DENIED")).toBe(true);
    await fireEvent.press(screen.getByText("닫기"));
    await press(btn);
    await act(async () => {});
    expect(has("mic-modal-PERMISSION_DENIED")).toBe(true);
    expect(m.stt.listening).toBe(false);
    await fireEvent.press(screen.getByText("닫기"));
    m.stt.perm = "granted";
    await press(btn);
    await act(async () => {});
    expect(m.stt.listening).toBe(true);
  });
  it("듣기 중 권한 오류 → 안내 창 → 다음에 누르면 다시 확인", async () => {
    const m = await open();
    await press(btn);
    await act(async () => m.stt.fail("PERMISSION_DENIED"));
    expect(has("mic-modal-PERMISSION_DENIED")).toBe(true);
    await fireEvent.press(screen.getByText("닫기"));
    const permission = jest.spyOn(m.stt, "permission");
    await press(btn);
    await act(async () => {});
    expect(permission).toHaveBeenCalledTimes(1);
    expect(m.stt.listening).toBe(true);
  });
  it("다시 확인하는 중 화면을 나가면 듣기를 시작하지 않음", async () => {
    const m = await open((x) => (x.stt.permission = boom));
    const d = deferred();
    m.stt.permission = () => d.p;
    await press(btn);
    expect(b()).toMatchObject(checking);
    await screen.unmount();
    await act(async () => d.resolve("granted"));
    expect(m.stt.listening).toBe(false);
  });
  if (which === "S07")
    it.each([["shadow-next", "granted"], ["shadow-next", "denied"], ["shadow-finish", "granted"], ["shadow-finish", "denied"]])("다시 확인하는 중 %s → 결과가 %s여도 듣기·안내 없음", async (move, result) => {
      const m = await open((x) => (x.stt.permission = boom));
      const d = deferred();
      m.stt.permission = () => d.p;
      await press(btn);
      await press(move);
      await act(async () => d.resolve(result));
      expect(m.stt.listening).toBe(false);
      expect(screen.queryByTestId(/^mic-modal-/)).toBeNull();
      expect(b()).toMatchObject(result === "granted" ? ready : blocked);
    });
});

const corr = (over = {}) => ({ original: "I want change room", corrected: "I want to change rooms.", natural: "Could I switch rooms?", meaningKo: "방을 바꾸고 싶어요.", explanationKo: "want 뒤에는 to change rooms", ...over });
const fb = (corrections: object[]) => ({ criteria: [], result: "retry", goodPoint: { quote: null, explanationKo: "좋아요" }, corrections, noCorrectionAlternative: null });

async function openFeedback(corrections: object[] = [corr(), corr({ corrected: "Second answer here.", meaningKo: "두 번째", explanationKo: "다른 설명" })]) {
  const m = await makeServices();
  await m.s.repos.settings.setLevel("INT");
  const cid = await m.s.repos.conversations.start(ID, "INT");
  L().start(ID, 1);
  L().setConversation(cid);
  useConversationSession.getState().addLine({ speaker: "user", text: "I want change room" });
  m.api.feedback.mockResolvedValue(fb(corrections));
  await renderWith(<FeedbackScreen lessonId={ID} />, m.s);
  await screen.findByTestId("fb-say-0");
  const score = async () => (await m.s.repos.conversations.get(cid))!.corrections[0].retryBestScore;
  return { m, score };
}
const answerShown = () => !!screen.queryByText(/I want to change rooms/) || !!screen.queryByText(/want 뒤에는/);

describe.each([["폰", 390, 844], ["태블릿", 1180, 820]])("TASK-089 S09 다시 말해 보기 (%s)", (_n, w, h) => {
  beforeEach(() => setWindow(w, h));
  it("확인 중 → 듣는 중 → 다 말했어요(1회, 비활성) → 결과. 그동안 정답이 보이지 않음", async () => {
    const { m, score } = await openFeedback();
    const d = deferred();
    m.stt.permission = () => d.p;
    await press("fb-say-0");
    expect(text("fb-say-0-status")).toBe("마이크 확인 중…");
    expect([has("fb-say-stop-0"), has("fb-say-cancel-0"), answerShown()]).toEqual([false, true, false]);
    const stop = jest.fn();
    const listen = m.stt.listen.bind(m.stt);
    m.stt.listen = (a, o) => ({ ...listen(a, o), stop });
    await act(async () => d.resolve("granted"));
    expect(text("fb-say-stop-0-status")).toBe("듣는 중…");
    expect(answerShown()).toBe(false);
    expect(screen.getByTestId("fb-say-stop-0").props.accessibilityLabel).toBe("다 말했어요");
    await press("fb-say-stop-0");
    expect(screen.getByTestId("fb-say-stop-0").props.accessibilityState.disabled).toBe(true);
    await press("fb-say-stop-0");
    expect(stop).toHaveBeenCalledTimes(1);
    expect(answerShown()).toBe(false);
    await act(async () => m.stt.say("I want to change rooms"));
    expect(text("fb-say-result-0")).toBe("성공 · 일치율 100%");
    expect([has("fb-recall-0"), answerShown(), await score()]).toEqual([false, true, 100]);
  });
  it("듣는 중 그만두기 → 카드 복원, 점수·안내·저장 없음, 다시 말할 수 있음", async () => {
    const { m, score } = await openFeedback();
    await press("fb-say-0");
    await press("fb-say-cancel-0");
    expect(m.stt.cancelled).toBe(1);
    expect([has("fb-recall-0"), has("fb-say-result-0"), has("fb-say-empty-0"), answerShown()]).toEqual([false, false, false, true]);
    expect(await score()).toBeNull();
    await press("fb-say-0");
    await act(async () => m.stt.say("I want to change rooms"));
    expect(await score()).toBe(100);
  });
  it("확인 중 그만두기 → 늦게 끝난 확인이 듣기를 시작하지 않고 안내도 없음", async () => {
    for (const result of ["granted", "denied"]) {
      resetStores();
      const { m } = await openFeedback();
      const d = deferred();
      m.stt.permission = () => d.p;
      await press("fb-say-0");
      await press("fb-say-cancel-0");
      expect(has("fb-recall-0")).toBe(false);
      await act(async () => d.resolve(result));
      expect(m.stt.listening).toBe(false);
      expect(screen.queryByTestId(/^mic-modal-/)).toBeNull();
      m.stt.permission = async () => "granted";
      await press("fb-say-0");
      expect(m.stt.listening).toBe(true);
      await screen.unmount();
    }
  });
  it("확인 실패 → 카드가 다시 보이고 CHECK_FAILED 안내", async () => {
    const { m } = await openFeedback();
    m.stt.permission = boom;
    await press("fb-say-0");
    expect([has("fb-recall-0"), has("mic-modal-CHECK_FAILED"), m.stt.listening]).toEqual([false, true, false]);
  });
});

describe("TASK-091 S09의 뜻 판정", () => {
  it.each([["빈 뜻", ""], ["영어뿐", "room change"], ["정답이 섞임", "want to change rooms: 방을 바꾸고 싶어요"]])("%s → 원문으로 묻고 정답·설명 없음", async (_n, meaningKo) => {
    await openFeedback([corr({ meaningKo })]);
    await press("fb-say-0");
    expect(text("fb-recall-0")).toBe("내 문장을 고쳐서 다시 말해 보세요 — “I want change room”");
    expect(answerShown()).toBe(false);
  });
  it("정상 뜻이면 지금과 같음", async () => {
    await openFeedback([corr()]);
    await press("fb-say-0");
    expect(text("fb-recall-0")).toBe("한국어 뜻을 보고 고친 문장을 말해 보세요 — 방을 바꾸고 싶어요.");
  });
});
