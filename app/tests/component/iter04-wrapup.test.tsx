// iter-04 TASK-091 카드 앞면 / TASK-092 녹음 삭제 실패 / TASK-093 미완료 안내 조건
import "../helpers/window";
import React from "react";
import { act, fireEvent, screen } from "@testing-library/react-native";
import { createServices } from "../../src/services/createServices";
import { clearQuietly } from "../../src/services/recordings";
import { cardCandidates } from "../../src/lib/cards";
import { usableMeaning } from "../../src/lib/meaning";
import { BundledContentSource } from "../../src/content/source";
import { DoneScreen } from "../../src/screens/DoneScreen";
import LessonLayout from "../../src/app/lesson/[id]/_layout";
import { useLessonSession } from "../../src/state/lessonSession";
import { Directory } from "../mocks/expo-file-system";
import * as fsMock from "../mocks/expo-file-system";
import { resetDbs } from "../helpers/db";
import { makeServices, renderWith, resetStores } from "../helpers/services";
import { setWindow } from "../helpers/window";

// 레슨 레이아웃은 나갈 때의 정리만 본다 (화면 이동은 routes.test.tsx)
jest.mock("expo-router", () => {
  const Stack = () => null;
  Stack.Screen = () => null;
  return { Stack, useRouter: () => ({}) };
});

const ID = "INT-TRV-01";
const boom = () => { throw new Error("busy"); };
beforeEach(() => { resetStores(); setWindow(390, 844); });
afterEach(() => jest.restoreAllMocks());
const L = () => useLessonSession.getState();
const EMPTY_FB = { criteria: [], result: "retry" as const, goodPoint: { quote: "", explanationKo: "" }, corrections: [], noCorrectionAlternative: null };

describe("TASK-091 usableMeaning", () => {
  const A = "I want to change rooms.";
  it.each([
    [A, "방을 바꾸고 싶어요.", "방을 바꾸고 싶어요."],
    [A, "  방을 바꾸고 싶어요. ", "방을 바꾸고 싶어요."],
    [A, "", null], [A, "  ", null], [A, null, null], [A, undefined, null],
    [A, "room change", null],
    [A, "want to change rooms: 방을 바꾸고 싶어요", null],
    [A, "want change to: 방", "want change to: 방"], // 순서가 다르면 정답이 아니다
    [A, "to change 하고 싶어요", "to change 하고 싶어요"], // 5단어 → 연속 3단어부터
    ["The Wi-Fi isn't working.", "Wi-Fi가 안 돼요.", "Wi-Fi가 안 돼요."],
    ["Check in, please.", "check in 해 주세요", null], // 3단어 → 2단어부터
    ["Thanks!", "Thanks! 고마워요", null],
  ])("%s / %s → %s", (corrected, meaning, out) => expect(usableMeaning(meaning, corrected)).toBe(out));

  const c = (over: object) => ({ original: "I want change room", corrected: A, natural: "n", meaningKo: "방을 바꾸고 싶어요.", explanationKo: "to change rooms 라고 해요", ...over });
  it.each([
    [{}, "방을 바꾸고 싶어요."],
    [{ meaningKo: "" }, "내 문장을 고쳐서 다시 말해 보세요 — “I want change room”"],
    [{ meaningKo: "room change" }, "내 문장을 고쳐서 다시 말해 보세요 — “I want change room”"],
    [{ meaningKo: "want to change rooms: 방 변경" }, "내 문장을 고쳐서 다시 말해 보세요 — “I want change room”"],
    [{ meaningKo: "", original: undefined }, "피드백에서 고친 문장을 말해 보세요"],
  ])("카드 앞면 %j → %s (설명·정답 없음, 카드는 항상 생성)", async (over, front) => {
    const lesson = await new BundledContentSource().getLesson(ID);
    const [card, ...rest] = cardCandidates(lesson, [c(over)], {});
    expect(rest).toHaveLength(0);
    expect(card).toMatchObject({ frontKo: front, backEn: A, sourceType: "correction" });
  });
  it("S16을 거쳐 저장된 카드에도 원문이 앞면으로 들어감", async () => {
    const m = await makeServices();
    L().start(ID, 1);
    L().setFeedback({ ...EMPTY_FB, corrections: [c({ meaningKo: "" })] });
    await renderWith(<DoneScreen lessonId={ID} />, m.s);
    await screen.findByTestId("done-cards");
    expect((await m.s.repos.reviews.all()).map((x) => x.frontKo)).toEqual(["내 문장을 고쳐서 다시 말해 보세요 — “I want change room”"]);
  });
});

describe("TASK-092 녹음 삭제 실패 (ISS-045)", () => {
  it("clearQuietly: 부르고, 예외를 삼키고, 아무것도 출력하지 않음", () => {
    const logs = (["log", "warn", "error"] as const).map((k) => jest.spyOn(console, k).mockImplementation(() => {}));
    const clear = jest.fn(boom);
    expect(() => clearQuietly(clear)).not.toThrow();
    expect(clear).toHaveBeenCalledTimes(1);
    logs.forEach((l) => expect(l).not.toHaveBeenCalled());
  });
  it("앱 시작: 삭제가 예외를 던져도 createServices 완료, 구독 함수 포함", async () => {
    resetDbs();
    fsMock.__fs.set(new Directory(fsMock.Paths.cache, "recordings").uri, new Set(["old.wav"]));
    const del = jest.spyOn(Directory.prototype, "delete").mockImplementation(boom);
    const s = await createServices({ push() {}, replace() {}, back() {} });
    expect(del).toHaveBeenCalled();
    expect(await s.repos.progress.all()).toEqual({});
    expect(typeof s.onOnlineChange(() => {})).toBe("function");
  });
  it("레슨 이탈: 예외 없이 사라짐", async () => {
    const m = await makeServices();
    m.recordings.clear.mockImplementation(boom);
    await renderWith(<LessonLayout />, m.s);
    expect(m.recordings.clear).not.toHaveBeenCalled();
    await screen.unmount();
    expect(m.recordings.clear).toHaveBeenCalledTimes(1);
  });
  it("마무리: 요약과 '홈으로'가 동작", async () => {
    const m = await makeServices();
    m.recordings.clear.mockImplementation(boom);
    L().start(ID, 1);
    await renderWith(<DoneScreen lessonId={ID} />, m.s);
    expect(await screen.findByTestId("done-cards")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("done-home"));
    expect(m.nav.replace).toHaveBeenCalledWith("/");
  });
});

describe("TASK-093 S16 미완료 안내 (ISS-046)", () => {
  type Case = [string, { feedback?: boolean; done?: boolean; progress?: boolean; broken?: boolean }, boolean];
  it.each<Case>([
    ["이번에 피드백을 받음", { feedback: true }, false],
    ["피드백 없음 + 이미 완료", { done: true }, false],
    ["피드백 없음 + 진행 중", { progress: true }, true],
    ["피드백 없음 + 기록 없음", {}, true],
    ["피드백 없음 + 진도를 읽지 못함", { broken: true }, false],
  ])("%s → 안내 %#", async (_n, o, shown) => {
    const m = await makeServices();
    L().start(ID, 1);
    if (o.feedback) L().setFeedback(EMPTY_FB);
    if (o.done) await m.s.repos.progress.markCompleted(ID);
    if (o.progress) await m.s.repos.progress.markInProgress(ID);
    if (o.broken) jest.spyOn(m.s.repos.progress, "all").mockRejectedValue(new Error("disk"));
    await renderWith(<DoneScreen lessonId={ID} />, m.s);
    await screen.findByTestId("done-home");
    expect(!!screen.queryByTestId("done-incomplete")).toBe(shown);
    await fireEvent.press(screen.getByTestId("done-home"));
    await act(async () => {});
    expect(!!screen.queryByTestId("done-incomplete")).toBe(shown); // 세션을 비운 뒤에도 그대로
  });
});
