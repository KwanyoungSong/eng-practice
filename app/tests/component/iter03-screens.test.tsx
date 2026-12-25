// iter-03 화면: TASK-072 저장 실패 / 078 재생·마이크 / 079 피드백 공용 부품 / 080 다시 말해 보기 가리기 / 081 로컬 날짜
import "../helpers/window";
import { inspect } from "node:util";
import React from "react";
import { act, fireEvent, screen, within } from "@testing-library/react-native";
import { LessonStartScreen } from "../../src/screens/LessonStartScreen";
import { ShadowScreen } from "../../src/screens/ShadowScreen";
import { FeedbackScreen } from "../../src/screens/FeedbackScreen";
import { ReviewScreen } from "../../src/screens/ReviewScreen";
import { ReviewCardsScreen } from "../../src/screens/ReviewCardsScreen";
import { DoneScreen } from "../../src/screens/DoneScreen";
import { ProgressScreen } from "../../src/screens/ProgressScreen";
import { ConversationDetailScreen } from "../../src/screens/ConversationDetailScreen";
import { autosave } from "../../src/services/autosave";
import { makeServices, renderWith, resetStores } from "../helpers/services";
import { setWindow } from "../helpers/window";
import { useLessonSession } from "../../src/state/lessonSession";
import { useConversationSession } from "../../src/state/conversationSession";

const ID = "INT-TRV-01";
let warn: jest.SpyInstance;
beforeEach(() => { resetStores(); setWindow(390, 844); warn = jest.spyOn(console, "warn").mockImplementation(() => {}); });
afterEach(() => warn.mockRestore());

const L = () => useLessonSession.getState();
const boom = async () => { throw new Error("disk full: SECRET"); };
const press = (id: string) => fireEvent.press(screen.getByTestId(id));
type Level = "BEG" | "INT" | "ADV";
const corr = (i: number, meaningKo = `뜻 ${i}`) => ({ original: `orig ${i} here`, corrected: `Corrected ${i} now.`, natural: `Natural ${i} now.`, meaningKo, explanationKo: `설명 ${i}` });
const fbData = (corrections = [corr(0), corr(1)]) => ({
  criteria: [{ id: "C2", met: false, quote: null }, { id: "C1", met: true, quote: "room 512" }],
  result: "almost" as const,
  goodPoint: { quote: "Hi, I'm in room 512.", explanationKo: "방 번호를 말했어요." },
  corrections,
  noCorrectionAlternative: corrections.length ? null : { en: "Could I switch rooms?", explanationKo: "요청형" },
});
async function openFeedback(data = fbData(), level: Level = "INT", prepare: (m: any) => void = () => {}) {
  const m = await makeServices();
  await m.s.repos.settings.setLevel(level);
  const cid = await m.s.repos.conversations.start(ID, level);
  L().start(ID, 1);
  L().setConversation(cid);
  useConversationSession.getState().addLine({ speaker: "user", text: "orig 0 here" });
  prepare(m);
  m.api.feedback.mockResolvedValue(data);
  await renderWith(<FeedbackScreen lessonId={ID} />, m.s);
  await screen.findByTestId("fb-result");
  return { m, cid };
}
const card = (en: string, over = {}) => ({ frontKo: `앞 ${en}`, contextKo: "호텔", backEn: en, sourceType: "shadowing" as const, sourceLessonId: ID, ...over });
async function openReview() {
  const m = await makeServices({ today: () => "2026-12-25" });
  for (const en of ["Can I pay by card?", "For here, please."]) await m.s.repos.reviews.create(card(en), "2026-12-24");
  const stop = jest.spyOn(m.tts, "stop");
  await renderWith(<ReviewScreen />, m.s);
  await screen.findByTestId("review-speak");
  await act(async () => {});
  return { m, stop };
}
async function openShadow(prepare: (m: any) => void = () => {}) {
  const m = await makeServices();
  await m.s.repos.settings.setLevel("INT");
  L().start(ID, 1);
  prepare(m);
  const order: string[] = [];
  jest.spyOn(m.tts, "stop").mockImplementation(() => { order.push("tts.stop"); });
  m.recordings.stop.mockImplementation(() => { order.push("rec.stop"); });
  m.recordings.play.mockImplementation(() => { order.push("rec.play"); });
  const speak = m.tts.speak.bind(m.tts);
  jest.spyOn(m.tts, "speak").mockImplementation((t, o) => { order.push("speak"); speak(t, o); });
  const listen = m.stt.listen.bind(m.stt);
  jest.spyOn(m.stt, "listen").mockImplementation((h, o) => { order.push("listen"); return listen(h, o); });
  await renderWith(<ShadowScreen lessonId={ID} />, m.s);
  await screen.findByTestId("shadow-record");
  await act(async () => {});
  return { m, order };
}

describe("TASK-072 자동 저장 실패", () => {
  it("autosave: 성공은 값을 돌려주고, 실패는 undefined·표시, 내용은 로그에 없음. start()에서 초기화", async () => {
    expect(await autosave("a", async () => 7)).toBe(7);
    expect(L().saveFailed).toBe(false);
    expect(await autosave("my label", boom)).toBeUndefined();
    expect(await autosave("sync", () => { throw new Error("x"); })).toBeUndefined();
    expect(L().saveFailed).toBe(true);
    expect(inspect(warn.mock.calls, { depth: 5 })).toContain("my label");
    expect(inspect(warn.mock.calls, { depth: 5 })).not.toMatch(/SECRET|disk full/);
    L().start(ID, 1);
    expect(L().saveFailed).toBe(false);
  });
  it("S05: 진행 중 저장 실패 → 다음 단계로 이동", async () => {
    const m = await makeServices();
    await m.s.repos.settings.setLevel("INT");
    jest.spyOn(m.s.repos.progress, "markInProgress").mockImplementation(boom);
    await renderWith(<LessonStartScreen lessonId={ID} />, m.s);
    await fireEvent.press(await screen.findByTestId("lesson-start"));
    expect(m.nav.push).toHaveBeenCalledWith(`/lesson/${ID}/listen`);
    expect(L().saveFailed).toBe(true);
  });
  it("S07: 결과 저장 실패 → 결과 표시·세션 결과 유지", async () => {
    const { m } = await openShadow((x) => jest.spyOn(x.s.repos.progress, "recordShadow").mockImplementation(boom));
    await press("shadow-record");
    await act(async () => m.stt.say("hi"));
    expect(screen.getByTestId("shadow-result")).toBeTruthy();
    expect(L().shadowResults[0]).toBeTruthy();
    expect(L().saveFailed).toBe(true);
  });
  it("S09: 피드백 저장 실패 → 피드백 표시 + 완료 기록, 다시 말해 보기도 동작", async () => {
    const { m } = await openFeedback(fbData(), "INT", (x) => jest.spyOn(x.s.repos.conversations, "saveFeedback").mockImplementation(boom));
    expect(screen.queryByTestId("fb-error")).toBeNull();
    expect((await m.s.repos.progress.all())[ID].status).toBe("completed");
    await press("fb-say-0");
    await act(async () => m.stt.say("corrected 0 now"));
    expect(screen.getByTestId("fb-say-result-0")).toBeTruthy();
  });
  it("S09: 완료 기록·재시도 점수 저장 실패 → 피드백과 결과는 그대로", async () => {
    const { m, cid } = await openFeedback(fbData(), "INT", (x) => {
      jest.spyOn(x.s.repos.progress, "markCompleted").mockImplementation(boom);
      jest.spyOn(x.s.repos.conversations, "setCorrectionRetryScore").mockImplementation(boom);
    });
    expect((await m.s.repos.conversations.get(cid))!.feedback).toBeTruthy();
    await press("fb-say-0");
    await act(async () => m.stt.say("corrected 0 now"));
    expect(screen.getByTestId("fb-say-result-0").props.children).toBe("성공 · 일치율 100%");
    expect(L().saveFailed).toBe(true);
  });
  it("S10: 결과 저장 실패 → 결과·안내, 다음 카드로 갈 수 있음", async () => {
    const { m } = await openReview();
    jest.spyOn(m.s.repos.reviews, "applyResult").mockImplementation(boom);
    await press("review-speak");
    await act(async () => m.stt.say("can I pay by card"));
    expect(screen.getByTestId("review-result")).toBeTruthy();
    expect(screen.getByTestId("review-save-failed").props.children).toBe("기록을 저장하지 못했어요");
    expect(screen.queryByTestId("review-next-date")).toBeNull();
    await press("review-next");
    expect(screen.getByTestId("review-front").props.children).toBe("앞 For here, please.");
  });
  it("S16: 카드 1장 실패·녹음 삭제 예외 → 나머지 저장, 안내, 홈 버튼. 완료면 미완료 안내 없음", async () => {
    const m = await makeServices({ now: () => 120_000 });
    L().start(ID, 1, 0);
    for (const i of [1, 6]) L().setShadowResult(i, { score: 40, verdict: "retry", recognized: "x" });
    L().setFeedback({ ...fbData([]), result: "success" });
    jest.spyOn(m.s.repos.reviews, "create").mockImplementationOnce(boom);
    m.recordings.clear.mockImplementation(() => { throw new Error("busy"); });
    await renderWith(<DoneScreen lessonId={ID} />, m.s);
    expect((await screen.findByTestId("done-cards")).props.children).toBe("새 복습 카드 1개");
    expect(screen.getByTestId("done-save-failed")).toBeTruthy();
    expect(screen.queryByTestId("done-incomplete")).toBeNull();
    expect(await m.s.repos.study.totalSeconds()).toBe(120);
    await press("done-home");
    expect(m.nav.replace).toHaveBeenCalledWith("/");
    expect(screen.getByTestId("done-save-failed")).toBeTruthy(); // 세션을 비운 뒤에도 문구 유지
    expect(screen.queryByTestId("done-incomplete")).toBeNull();
  });
});

describe("TASK-078 재생과 마이크", () => {
  it("S10: 재생 중 이탈 → 정지, 다음 카드·복습 끝 → 정지", async () => {
    const { m, stop } = await openReview();
    for (const answer of ["can I pay by card", "for here please"]) {
      await press("review-speak");
      expect(screen.getByTestId("review-listen").props.accessibilityState.disabled).toBe(true);
      await act(async () => m.stt.say(answer));
      await press("review-listen");
      stop.mockClear();
      await press("review-next");
      expect(stop).toHaveBeenCalled();
    }
    expect(m.nav.back).toHaveBeenCalled();
    stop.mockClear();
    await screen.unmount();
    expect(stop).toHaveBeenCalled();
    expect(m.recordings.stop).toHaveBeenCalled();
  });
  it("S07: 재생 중 다음 문장·다음 단계·이탈 → 원어민·내 목소리 모두 정지", async () => {
    const { order } = await openShadow();
    for (const id of ["shadow-next", "shadow-finish"]) {
      await press("shadow-listen");
      order.length = 0;
      await press(id);
      expect(order).toEqual(expect.arrayContaining(["tts.stop", "rec.stop"]));
    }
    order.length = 0;
    await screen.unmount();
    expect(order).toEqual(expect.arrayContaining(["tts.stop", "rec.stop"]));
  });
  it("S07: 녹음 중 원어민 듣기 비활성, 재녹음은 두 재생을 멈춘 뒤 듣기, 두 재생은 서로를 멈춤", async () => {
    const { m, order } = await openShadow();
    await press("shadow-record");
    expect(screen.getByTestId("shadow-listen").props.accessibilityState.disabled).toBe(true);
    await press("shadow-listen");
    expect(order).not.toContain("speak");
    await act(async () => m.stt.say("hello"));
    order.length = 0;
    await press("shadow-listen");
    expect(order).toEqual(["rec.stop", "speak"]);
    order.length = 0;
    await press("shadow-myvoice");
    expect(order).toEqual(["tts.stop", "rec.play"]);
    order.length = 0;
    await press("shadow-record");
    expect(order).toEqual(["tts.stop", "rec.stop", "listen"]);
  });
});

describe("TASK-079 피드백 공용 부품", () => {
  /** 화면의 모든 글자 (뜻 줄 제외) */
  const textsIn = (ids: string[]) => ids.flatMap((id) => within(screen.getByTestId(id)).getAllByText(/./).map((n: any) => [n.props.children].flat().join("")).filter((t: string) => !t.startsWith("뜻: ") && t !== "다시 말해 보기"));
  async function detail(data: any, level: Level, lessonId = ID) {
    const m = await makeServices();
    await m.s.repos.settings.setLevel("INT");
    const cid = await m.s.repos.conversations.start(lessonId, level);
    await m.s.repos.conversations.saveFeedback(cid, data);
    await renderWith(<ConversationDetailScreen conversationId={cid} />, m.s);
    await screen.findByTestId("cd-feedback");
  }
  it("S13: 레슨 제목·조건 설명과 인용·잘한 점 인용·자연스러운 표현", async () => {
    await detail(fbData(), "INT");
    expect(screen.getByTestId("cd-title").props.children).not.toBe(ID);
    expect(screen.getByText("✓ 달성 · C1 방 번호(또는 이름)를 말함")).toBeTruthy();
    expect(screen.getByText("“Hi, I'm in room 512.”")).toBeTruthy();
    expect(screen.getByText("더 자연스러운 표현: Natural 0 now.")).toBeTruthy();
    expect(within(screen.getByTestId("cd-crit-C1")).getByText(/room 512/)).toBeTruthy();
  });
  it("S13: 현재 레벨이 INT여도 BEG로 한 대화에는 자연스러운 표현 없음", async () => {
    await detail(fbData(), "BEG");
    expect(screen.queryByText(/더 자연스러운 표현/)).toBeNull();
  });
  it("S13: 교정이 없으면 대안 표현", async () => {
    await detail(fbData([]), "INT");
    expect(within(screen.getByTestId("cd-no-corrections")).getByText("더 나은 표현: Could I switch rooms?")).toBeTruthy();
  });
  it("없는 레슨이면 ID로 표시", async () => {
    await detail(fbData(), "INT", "GONE-01");
    expect(screen.getByTestId("cd-title").props.children).toBe("GONE-01");
    expect(screen.getByText("✓ 달성 · C1")).toBeTruthy();
  });
  it("같은 피드백이면 S09와 S13의 조건·교정·잘한 점 문구가 같음 (뜻 줄 제외)", async () => {
    const parts = (p: string) => textsIn([`${p}-crit-C2`, `${p}-crit-C1`, `${p}-corr-0`, `${p}-corr-1`]).concat(screen.getByTestId(`${p}-good-explain`).props.children);
    await openFeedback();
    const s09 = parts("fb");
    await screen.unmount();
    await detail(fbData(), "INT");
    expect(screen.getByTestId("cd-meaning-0").props.children).toBe("뜻: 뜻 0");
    expect(parts("cd")).toEqual(s09);
    expect(s09.length).toBeGreaterThan(8);
  });
  it("S11: 출처는 레슨 제목, 없는 레슨이면 ID", async () => {
    const m = await makeServices();
    await m.s.repos.reviews.create(card("One."), "2026-12-24");
    await m.s.repos.reviews.create(card("Two.", { sourceLessonId: "GONE-01" }), "2026-12-24");
    const title = (await m.s.content.getLesson(ID)).title.ko;
    await renderWith(<ReviewCardsScreen />, m.s);
    expect(await screen.findByText(new RegExp(`^출처 GONE-01 ·`))).toBeTruthy();
    expect(screen.getAllByText(/^출처/).some((n: any) => n.props.children.startsWith(`출처 ${title} ·`))).toBe(true);
  });
});

describe("TASK-080 다시 말해 보기 가리기", () => {
  const HIDDEN = [/orig 0/, /Corrected 0/, /Natural 0/, /설명 0/];
  it.each([["폰", 390, 844], ["태블릿", 1180, 820]] as const)("%s: 말하는 동안 뜻만 보이고, 끝나면 다시 보임", async (kind, w, h) => {
    setWindow(w, h);
    const { m } = await openFeedback();
    for (const [result, after] of [["corrected 0 now", "fb-say-result-0"], ["", "fb-say-empty-0"]] as const) {
      await press("fb-say-0");
      expect(screen.getByTestId("fb-recall-0").props.children).toBe("한국어 뜻을 보고 고친 문장을 말해 보세요 — 뜻 0");
      for (const re of HIDDEN) expect(screen.queryByText(re)).toBeNull();
      if (kind === "폰") expect(screen.getByText("고친 문장: Corrected 1 now.")).toBeTruthy(); // 다른 카드는 그대로
      else expect(screen.getByText("1. 말하는 중…")).toBeTruthy();
      await act(async () => m.stt.say(result));
      expect(screen.queryByTestId("fb-recall-0")).toBeNull();
      expect(screen.getByText("고친 문장: Corrected 0 now.")).toBeTruthy();
      expect(screen.getByTestId(after)).toBeTruthy();
    }
  });
  it.each(["", "room change"])("뜻이 '%s'이면 내 원문과 안내, 정답은 없음", async (meaning) => {
    await openFeedback(fbData([corr(0, meaning)]));
    await press("fb-say-0");
    expect(screen.getByTestId("fb-recall-0").props.children).toBe("내 문장을 고쳐서 다시 말해 보세요 — “orig 0 here”");
    for (const re of HIDDEN.slice(1)) expect(screen.queryByText(re)).toBeNull();
  });
  it("권한 거부 → 카드 다시 표시, 권한을 확인하는 동안에도 가려져 있음, 펼친 설명 유지", async () => {
    const { m } = await openFeedback(fbData(), "ADV");
    await press("fb-ko-0");
    let answer!: (v: string) => void;
    m.stt.permission = (() => new Promise((r) => (answer = r))) as any;
    await act(async () => { screen.getByTestId("fb-say-0").props.onClick({ stopPropagation() {}, nativeEvent: {} }); });
    expect(screen.getByTestId("fb-recall-0")).toBeTruthy();
    expect(screen.queryByTestId("fb-ko-0")).toBeNull();
    await act(async () => answer("denied"));
    expect(screen.getByTestId("mic-modal-PERMISSION_DENIED")).toBeTruthy();
    expect(screen.getByText("고친 문장: Corrected 0 now.")).toBeTruthy();
    expect(screen.getByTestId("fb-explain-0")).toBeTruthy();
  });
});

describe("TASK-081 최근 대화 날짜", () => {
  it("UTC 12월 24일 23시 = 한국 12월 25일로 표시 (표준 시간대는 globalSetup)", async () => {
    const m = await makeServices();
    const cid = await m.s.repos.conversations.start(ID, "INT");
    await m.s.repos.conversations.end(cid, "user_end", 1, 0);
    await m.db.runAsync("UPDATE conversation SET started_at = ? WHERE id = ?", ["2026-12-24T23:00:00.000Z", cid]);
    await renderWith(<ProgressScreen />, m.s);
    await screen.findByTestId(`pg-conv-${cid}`);
    expect(screen.getByText("2026-12-25 · 1턴")).toBeTruthy();
  });
});
