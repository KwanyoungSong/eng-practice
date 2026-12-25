// iter-05 TASK-109 튜토리얼(실제 라우트) / TASK-110 설정 / TASK-111 홈 연결 배너 / TASK-103 앱 시작
import "../helpers/window";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { act, fireEvent } from "@testing-library/react-native";
import { renderRouter, screen } from "expo-router/testing-library";
import { AppState } from "react-native";
import { openAppDb } from "../../src/data/db";
import { openRepos, Repos } from "../../src/data/repos";
import { SettingsRepo } from "../../src/data/repos/settings";
import { ko } from "../../src/i18n/ko";
import { HomeScreen } from "../../src/screens/HomeScreen";
import { SettingsScreen } from "../../src/screens/SettingsScreen";
import { TutorialScreen } from "../../src/screens/TutorialScreen";
import { useSettingsStore } from "../../src/state/settingsStore";
import { resetDbs } from "../helpers/db";
import { makeServices, renderWith, resetStores } from "../helpers/services";
import { setWindow } from "../helpers/window";

let repos: Repos;
beforeEach(async () => {
  resetDbs();
  resetStores();
  setWindow(390, 844);
  repos = await openRepos(await openAppDb());
});
afterEach(() => jest.restoreAllMocks());
const press = async (id: string) => { await fireEvent.press(screen.getByTestId(id)); await act(async () => {}); };
const pressText = async (t: string) => { await fireEvent.press(screen.getByText(t)); await act(async () => {}); };
const has = (id: string) => !!screen.queryByTestId(id);
const at = (): string => (screen as any).getPathname();
let mounted = false;
beforeEach(() => { mounted = false; });
/** 앱을 켠다. 두 번째부터는 껐다 켠 것 (DB는 남음) */
const relaunch = async () => {
  if (mounted) await screen.unmount();
  mounted = true;
  resetStores();
  await renderRouter("./src/app", { initialUrl: "/" });
  for (let i = 0; i < 3; i++) await act(async () => {});
};
const page = () => screen.getByTestId("tut-page").props.children;
const header = () => (screen as any).container.queryAll((n: any) => n.type === "RNSScreenStackHeaderConfig").filter((n: any) => !n.props.hidden).at(-1).props;
/** 개인정보 → 마이크 권한 → 레벨 고르는 두 갈래 */
const toChoice = async () => { await press("onboarding-confirm"); };

describe("TASK-109 첫 실행", () => {
  it("직접 선택: 안내 → 레벨 → 튜토리얼 4쪽 → 홈. 다시 켜면 홈", async () => {
    await relaunch();
    expect(at()).toBe("/onboarding");
    await toChoice();
    await pressText(ko.onboarding.skip);
    await press("level-INT");
    expect(at()).toBe("/tutorial");
    expect(header()).toMatchObject({ title: "사용법", hideBackButton: true });
    expect(await repos.settings.getAll()).toMatchObject({ level: "INT", onboarded: true, tutorialPending: true });
    for (let i = 1; i <= 3; i++) {
      expect(page()).toBe(`${i}/4`);
      await press("tut-next");
    }
    expect([page(), has("tut-next")]).toEqual(["4/4", false]);
    await press("tut-start");
    expect(at()).toBe("/");
    expect((await repos.settings.getAll()).tutorialPending).toBe(false);
    await relaunch();
    expect(at()).toBe("/");
    expect(await screen.findByTestId("home-level")).toBeTruthy();
  });
  it("진단: 2쪽에서 껐다 켜면 1쪽부터, 건너뛰면 다음부터 홈", async () => {
    await relaunch();
    await toChoice();
    await pressText(ko.onboarding.toDiagnosis);
    for (let i = 0; i < 6; i++) await press("dx-cannot");
    await pressText(ko.diagnosis.startWith);
    expect(at()).toBe("/tutorial");
    await press("tut-next");
    expect(page()).toBe("2/4");
    await relaunch();
    expect([at(), page()]).toEqual(["/tutorial", "1/4"]);
    await press("tut-skip");
    expect(at()).toBe("/");
    await relaunch();
    expect(at()).toBe("/");
  });
  it("쓰던 사용자(새 설정 행이 없음)에게는 자동으로 보이지 않음", async () => {
    await repos.settings.setLevel("INT");
    await repos.settings.set("onboarded", true);
    await relaunch();
    expect(at()).toBe("/");
  });
  it("저장이 실패해도 홈으로 가고, 다음 실행 때 한 번 더 보임", async () => {
    await repos.settings.setLevel("INT");
    await repos.settings.set("tutorialPending", true);
    await repos.settings.set("onboarded", true);
    jest.spyOn(console, "warn").mockImplementation(() => {});
    await relaunch();
    expect(at()).toBe("/tutorial");
    const set = jest.spyOn(SettingsRepo.prototype, "set").mockRejectedValue(new Error("disk full"));
    await press("tut-skip");
    expect(at()).toBe("/");
    set.mockRestore();
    await relaunch();
    expect(at()).toBe("/tutorial");
  });
  it("모두 삭제 → 다시 온보딩부터, 끝나면 튜토리얼", async () => {
    await repos.settings.setLevel("INT");
    await repos.settings.set("onboarded", true);
    await repos.settings.set("turnGapMs", 2000);
    await relaunch();
    await pressText(ko.home.settings);
    await press("set-wipe");
    await press("set-wipe-yes");
    await press("set-wipe-yes");
    expect(at()).toBe("/onboarding");
    await toChoice();
    await pressText(ko.onboarding.skip);
    await press("level-BEG");
    expect(at()).toBe("/tutorial");
    expect(useSettingsStore.getState().settings.turnGapMs).toBe(1000);
  });
  it("설정에서 열면 '닫기'만 있고 설정으로 돌아옴. 보여 줄 차례는 바뀌지 않음", async () => {
    await repos.settings.setLevel("INT");
    await repos.settings.set("onboarded", true);
    await relaunch();
    await pressText(ko.home.settings);
    await press("set-tutorial");
    expect(at()).toBe("/tutorial");
    expect(header().hideBackButton).toBe(false);
    const set = jest.spyOn(SettingsRepo.prototype, "set");
    for (let i = 0; i < 3; i++) await press("tut-next");
    expect([has("tut-close"), has("tut-skip"), has("tut-start"), has("tut-prev")]).toEqual([true, false, false, true]);
    await press("tut-close");
    expect(at()).toBe("/settings");
    expect(set).not.toHaveBeenCalled();
  });
  it("앱 시작에서 재생 세션을 정해진 값으로 1회. 실패해도 앱이 열림 (TASK-103)", async () => {
    const audio = jest.requireMock("expo-audio");
    jest.spyOn(console, "warn").mockImplementation(() => {});
    audio.setAudioModeAsync.mockClear();
    audio.setAudioModeAsync.mockRejectedValueOnce(new Error("native"));
    await relaunch();
    expect(audio.setAudioModeAsync.mock.calls).toEqual([[{ playsInSilentMode: true, interruptionMode: "doNotMix", allowsRecording: false }]]);
    expect(at()).toBe("/onboarding");
  });
});

describe("TASK-109 화면", () => {
  it("문구가 PRD §3.4 표·각주와 같음", () => {
    const prd = fs.readFileSync(path.join(__dirname, "../../../loop/iter-01/20-prd.md"), "utf8");
    const rows = [...prd.matchAll(/^\| \d\/4 \| (.+?) \| (.+?) \| .+ \|$/gm)].map((r) => ({ title: r[1], body: r[2] }));
    expect(rows).toHaveLength(4);
    expect(ko.tutorial.pages).toEqual(rows);
    expect(prd).toContain(`"${ko.tutorial.footnote}"`);
  });
  it("본문에 나오는 버튼 이름이 실제 버튼과 같음", () => {
    const all = ko.tutorial.pages.map((p) => p.body).join(" ");
    for (const name of [ko.mic.done, ko.roleplay.hint, ko.roleplay.keyboard, ko.roleplay.edit, ko.feedback.sayAgain]) expect(all).toContain(`"${name}"`);
    expect(ko.tutorial.footnote).toContain(`'${ko.settings.voice}'`);
  });
  it.each([["폰 세로", 390, 844], ["폰 가로", 844, 390], ["태블릿", 1180, 820]])("%s: 버튼은 스크롤 밖에 있고 두 번 눌러도 이동 1회", async (_n, w, h) => {
    setWindow(w, h);
    const m = await makeServices();
    await renderWith(<TutorialScreen />, m.s);
    expect(has("tut-prev")).toBe(false);
    await press("tut-next");
    await press("tut-prev");
    expect(page()).toBe("1/4");
    for (const id of ["tut-skip", "tut-next"]) {
      let n: any = screen.getByTestId(id);
      while (n && n.type !== "RCTScrollView") n = n.parent;
      expect(n).toBeFalsy();
    }
    await press("tut-next");
    expect((screen.getByTestId("tut-picture-2", { includeHiddenElements: true }) as any).queryAll((n: any) => n.type === "SymbolView").map((n: any) => n.props.name.ios)).toEqual(["mic.fill", "stop.fill"]);
    await press("tut-skip");
    await press("tut-skip");
    expect(m.nav.replace.mock.calls).toEqual([["/"]]);
  });
});

describe("TASK-110 설정", () => {
  const V = (id: string, name: string, quality: any, language = "en-US") => ({ id, name, language, quality });
  async function open(voices: any[], prepare: (m: any) => Promise<void> = async () => {}) {
    const m = await makeServices();
    m.tts.voices = voices;
    await m.s.repos.settings.setLevel("INT");
    await prepare(m);
    await renderWith(<SettingsScreen />, m.s);
    await screen.findByTestId("set-voice-auto-now");
    return m;
  }
  const items = () => screen.getAllByTestId(/^set-voice-(?!auto|guide)/).map((n: any) => n.props.testID.replace("set-voice-", ""));
  const now = () => screen.getByTestId("set-voice-auto-now").props.children;
  const all = [V("s", "Samantha", "default"), V("d", "Daniel", "premium", "en-GB"), V("e", "Evan(고품질)", "enhanced"), V("a", "Ava(프리미엄)", "premium")];

  it("자동이 맨 위이고 지금 음성을 보임, 음질순과 음질 글자, 이름에 음질이 두 번 나오지 않음", async () => {
    await open(all);
    expect(items()).toEqual(["default", "a", "e", "s"]);
    expect([screen.getByText("자동 (추천)"), now()]).toEqual([expect.anything(), "Ava · 프리미엄"]);
    for (const t of ["Evan · 고품질", "Samantha · 기본 품질"]) expect(screen.getByText(t)).toBeTruthy();
    expect(has("set-voice-guide")).toBe(false);
  });
  it("고품질이 없으면 안내문, 받고 돌아오면 목록·자동이 바뀌고 안내문이 사라짐", async () => {
    const cbs: ((s: string) => void)[] = [];
    jest.spyOn(AppState, "addEventListener").mockImplementation(((_e: string, cb: any) => { cbs.push(cb); return { remove() {} }; }) as any);
    const m = await open(all.slice(0, 2));
    expect(now()).toBe("기기 기본 음성");
    expect(screen.getByTestId("set-voice-guide").props.children).toMatch(/읽기 및 말하기 › 음성 › 영어에서 '프리미엄'이나 '고품질' 음성/);
    m.tts.voices = all;
    await act(async () => cbs.forEach((cb) => cb("active")));
    expect([has("set-voice-guide"), now(), items().length]).toEqual([false, "Ava · 프리미엄", 4]);
  });
  it("고른 음성이 지워졌으면 '자동'이 선택된 것으로 보임", async () => {
    await open(all, (m) => m.s.repos.settings.set("ttsVoiceId", "gone"));
    expect(screen.getByTestId("set-voice-default").props.accessibilityState.selected).toBe(true);
  });
  it("대화 간격 5개: 이름, 저장, 레벨을 바꿔도 유지", async () => {
    const m = await open(all, (x) => x.s.repos.settings.set("turnGapMs", 1000));
    expect(screen.getByText("역할극에서 내 말이 끝난 뒤 AI가 말하기 전에 쉬는 시간이에요.")).toBeTruthy();
    expect(screen.getByTestId("set-gap-1000").props.accessibilityState.selected).toBe(true);
    for (const [ms, label] of [[0, "없음"], [500, "0.5초"], [1000, "1초"], [1500, "1.5초"], [2000, "2초"]] as const) {
      expect(screen.getByTestId(`set-gap-${ms}`).props.accessibilityLabel).toBe(label);
      await press(`set-gap-${ms}`);
      expect((await m.s.repos.settings.getAll()).turnGapMs).toBe(ms);
    }
    await press("set-level-ADV");
    expect(await m.s.repos.settings.getAll()).toMatchObject({ level: "ADV", turnGapMs: 2000 });
  });
});

it("TASK-111 홈: 첫 확인 전에는 배너 없음, 머무는 동안 연결 변화에 따라 나타나고 사라짐", async () => {
  let resolve!: (v: boolean) => void;
  const m = await makeServices({ isOnline: () => new Promise((r) => (resolve = r)) });
  await m.s.repos.settings.setLevel("INT");
  await renderWith(<HomeScreen />, m.s);
  await screen.findByTestId("home-level");
  expect(has("home-offline")).toBe(false);
  await act(async () => resolve(false));
  expect(has("home-offline")).toBe(true);
  await act(async () => m.net.emit(true));
  expect(has("home-offline")).toBe(false);
  await act(async () => m.net.emit(false));
  expect(has("home-offline")).toBe(true);
});
