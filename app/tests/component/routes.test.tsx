// TASK-061 재진입 갱신·복습 카드 진입 / TASK-062 헤더 제목·뒤로 버튼 — 실제 라우트(src/app)를 렌더한다
import "../helpers/window";
import { act, fireEvent } from "@testing-library/react-native";
import { renderRouter, screen } from "expo-router/testing-library";
import { router } from "expo-router";
import { openAppDb } from "../../src/data/db";
import { openRepos, Repos } from "../../src/data/repos";
import { resetDbs } from "../helpers/db";
import { resetStores } from "../helpers/services";
import { setWindow } from "../helpers/window";
import { addDays, localDay } from "../../src/lib/date";
import { useLessonSession } from "../../src/state/lessonSession";
import { ko } from "../../src/i18n/ko";
import * as SrMock from "../mocks/expo-speech-recognition";
import { ReviewRepo } from "../../src/data/repos/review";

const TODAY = localDay();
const card = { frontKo: "카드로 계산해도 되나요?", contextKo: "카페", backEn: "Can I pay by card?", sourceType: "shadowing" as const, sourceLessonId: "BEG-DAY-01" };
let repos: Repos;

beforeEach(async () => {
  resetDbs();
  resetStores();
  setWindow(390, 844);
  repos = await openRepos(await openAppDb()); // 앱이 여는 것과 같은 (목) DB
  await repos.settings.setLevel("INT");
  await repos.settings.set("onboarded", true);
});
const open = async (initialUrl = "/") => {
  await renderRouter("./src/app", { initialUrl });
  await act(async () => {});
};
const go = (fn: () => void) => act(async () => fn());
const pathname = (): string => (screen as any).getPathname();
/** 화면에 있는 헤더 설정 (맨 위가 마지막) */
const headers = () => (screen as any).container.queryAll((n: any) => n.type === "RNSScreenStackHeaderConfig").filter((n: any) => !n.props.hidden).map((n: any) => n.props.title);

describe("TASK-061 재진입", () => {
  it("홈 → 복습 완료 → 뒤로 → '오늘 복습' 버튼 사라짐, 첫 진입 로드는 1회", async () => {
    await repos.reviews.create(card, addDays(TODAY, -1));
    const due = jest.spyOn(ReviewRepo.prototype, "due");
    await open();
    expect(await screen.findByTestId("home-review")).toBeTruthy();
    expect(due).toHaveBeenCalledTimes(1);
    due.mockRestore();
    await fireEvent.press(screen.getByTestId("home-review"));
    await fireEvent.press(await screen.findByTestId("review-speak"));
    await act(async () => {
      SrMock.__emit("result", { isFinal: true, results: [{ transcript: "can i pay by card" }] });
      SrMock.__emit("end");
    });
    await fireEvent.press(await screen.findByTestId("review-next"));
    await act(async () => {});
    expect(pathname()).toBe("/");
    expect(screen.queryByTestId("home-review")).toBeNull();
  });
  it("레슨을 마치고 홈으로 → 완료 표시, 홈은 1겹", async () => {
    await open();
    await go(() => router.push("/lesson/INT-TRV-01"));
    await go(() => useLessonSession.getState().start("INT-TRV-01", 1));
    await go(() => router.push("/lesson/INT-TRV-01/done"));
    await repos.progress.markCompleted("INT-TRV-01");
    await fireEvent.press(await screen.findByTestId("done-home"));
    await act(async () => {});
    expect(pathname()).toBe("/");
    expect(router.canGoBack()).toBe(false);
    expect((await screen.findByTestId("lesson-status-INT-TRV-01")).props.children).toBe("✓ 완료");
  });
  it("진도의 '복습 카드 보기' → /review/cards, 삭제하고 돌아오면 장수 갱신", async () => {
    await repos.reviews.create(card, TODAY);
    await open("/progress");
    await fireEvent.press(await screen.findByText("복습 카드 보기 (1장)"));
    expect(pathname()).toBe("/review/cards");
    const [c] = await repos.reviews.all();
    await fireEvent.press(await screen.findByTestId(`card-delete-${c.id}`));
    await fireEvent.press(screen.getByTestId(`card-confirm-${c.id}`));
    await go(() => router.back());
    expect(await screen.findByText("복습 카드 보기 (0장)")).toBeTruthy();
  });
});

describe("TASK-062 헤더", () => {
  it.each([
    ["/", ko.titles.home],
    ["/diagnosis", ko.titles.diagnosis],
    ["/level", ko.titles.level],
    ["/onboarding", ko.titles.onboarding],
    ["/review", ko.titles.review],
    ["/review/cards", ko.titles.reviewCards],
    ["/progress", ko.titles.progress],
    ["/progress/conversation/x", ko.titles.conversation],
    ["/settings", ko.titles.settings],
    ["/lesson/INT-TRV-01", ko.titles.lessonStart],
    ["/lesson/INT-TRV-01/listen", ko.titles.listen],
    ["/lesson/INT-TRV-01/shadow", ko.titles.shadow],
    ["/lesson/INT-TRV-01/roleplay", ko.titles.roleplay],
    ["/lesson/INT-TRV-01/feedback", ko.titles.feedback],
    ["/lesson/INT-TRV-01/done", ko.titles.done],
  ])("%s 제목 = %s", async (url, title) => {
    await open(url);
    const all = headers();
    expect(all[all.length - 1]).toBe(title);
    for (const t of all) expect(t).toMatch(/[가-힣]/); // 라우트 이름 그대로인 제목 0건
    // S05~S08 에만 뒤로 버튼
    const hasBack = /^\/lesson\/INT-TRV-01(\/(listen|shadow|roleplay))?$/.test(url);
    expect(screen.queryAllByTestId("lesson-back").length > 0).toBe(hasBack);
  });
  it("뒤로 버튼: 이전 단계 → 레슨 시작 → 홈", async () => {
    await open();
    await go(() => router.push("/lesson/INT-TRV-01"));
    await go(() => router.push("/lesson/INT-TRV-01/listen"));
    const back = async () => {
      const b = screen.getAllByTestId("lesson-back");
      await fireEvent.press(b[b.length - 1]);
      await act(async () => {});
    };
    await back();
    expect(pathname()).toBe("/lesson/INT-TRV-01");
    await back();
    expect(pathname()).toBe("/");
  });
  it("갈 곳이 없으면 홈으로", async () => {
    await open("/lesson/INT-TRV-01");
    await fireEvent.press(screen.getByTestId("lesson-back"));
    await act(async () => {});
    expect(pathname()).toBe("/");
  });
});
