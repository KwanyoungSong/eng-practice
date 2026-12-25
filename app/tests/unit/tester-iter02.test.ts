// tester (iter-02 5단계) 독립 단위 검증 — 비교 엔진·콘텐츠 패치·음성 어댑터·설정 정책
import * as fs from "node:fs";
import * as path from "node:path";
import { compareSentence } from "../../src/lib/compare/align";
import { compareHintsFor } from "../../src/lib/compare/hints";
import { DeviceStt, DeviceTts, ttsTimeoutMs, VOICE_END_SILENCE_MS } from "../../src/services/speech";
import { createNav } from "../../src/services/nav";
import { useSettingsStore } from "../../src/state/settingsStore";
import { validateContent } from "../../src/content/validate";
import type { Lesson } from "../../src/content/schema";
import { clone, loadContentFiles } from "../helpers/content";
import { freshRepos, resetDbs } from "../helpers/db";
import * as SrMock from "../mocks/expo-speech-recognition";

const files = loadContentFiles();
const lessons = Object.values(files.lessons) as Lesson[];
const byId = (id: string) => files.lessons[id] as Lesson;

describe("TC-006-2x 와일드카드 비교 (ISS-003, REQ-006)", () => {
  const T = "I'm Jihoon from the marketing team.";
  const cmp = (rec: string) => compareSentence(T, rec, undefined, ["Jihoon"]);
  it.each([
    ["0단어", "i'm from the marketing team", false],
    ["1단어", "i'm sora from the marketing team", true],
    ["3단어", "i'm kim so ra from the marketing team", true],
  ])("TC-006-20 경계 %s", (_n, rec, full) => expect(cmp(rec).score === 100).toBe(full));
  it("TC-006-21 경계 4단어: 이름 자리는 3단어까지만 흡수, 나머지는 extra", () => {
    const r = cmp("i'm mister kim so ra from the marketing team");
    expect(r.extra).toHaveLength(1);
    expect(r.recognizedTokens).toHaveLength(10);
  });
  it("TC-006-22 오류: 이름 다음 단어를 빼먹으면 와일드카드가 가려 주지 않음", () => {
    const r = cmp("i'm sora the marketing team");
    expect(r.words.find((w) => w.text === "from")!.status).toBe("missing");
    expect(r.score).toBeLessThan(100);
  });
  it("TC-006-23 빈 인식 0%, 엉뚱한 말은 통과하지 않음", () => {
    expect(cmp("").score).toBe(0);
    expect(cmp("good morning everyone").verdict).toBe("retry");
  });
  it("TC-006-24 레슨 데이터: BEG-BIZ-01 이름, BEG-TRV-01 도시, ADV-BIZ-01 up front", () => {
    const run = (id: string, i: number, swap: [string, string]) => {
      const l = byId(id);
      const en = l.shadowing[i - 1].en;
      expect(en).toContain(swap[0]);
      const h = compareHintsFor(l, en);
      return compareSentence(en, en.replace(swap[0], swap[1]).toLowerCase().replace(/[.,?!]/g, ""), h.aliases, h.wildcards).score;
    };
    expect(run("BEG-BIZ-01", 3, ["Jihoon", "Min Su"])).toBe(100);
    expect(run("BEG-TRV-01", 2, ["Los Angeles", "New York City"])).toBe(100);
    expect(run("BEG-TRV-01", 2, ["Los Angeles", "Seoul"])).toBe(100);
    expect(run("ADV-BIZ-01", 6, ["upfront", "up front"])).toBe(100);
  });
  it("TC-006-25 회귀: 72문장 모두 원문 그대로 말하면 100% (힌트 적용)", () => {
    const bad = lessons.flatMap((l) => l.shadowing.map((x) => {
      const h = compareHintsFor(l, x.en);
      return [x.en, compareSentence(x.en, x.en.toLowerCase().replace(/[.,?!]/g, ""), h.aliases, h.wildcards).score] as const;
    })).filter(([, s]) => s !== 100);
    expect(bad).toEqual([]);
  });
  it("TC-006-26 회귀: 목표 표현을 레슨 합집합 별칭으로 비교해도 원문 그대로면 100%", () => {
    const bad = lessons.flatMap((l) => l.targetExpressions.map((x) => {
      const h = compareHintsFor(l, x.en);
      return [x.en, compareSentence(x.en, x.en, h.aliases, h.wildcards).score] as const;
    })).filter(([, s]) => s !== 100);
    expect(bad).toEqual([]);
  });
});

describe("TC-C 콘텐츠 패치 대조 (ISS-004·007·017, 스크립트와 별개 파서)", () => {
  const md = fs.readFileSync(path.resolve(__dirname, "../../../loop/iter-02/21-lessons-patch.md"), "utf8");
  const section = (h: string) => md.split(/^## /m).find((s) => s.startsWith(h))!;
  const rows = (s: string) => s.split("\n").filter((x) => /^\|/.test(x) && !/^\|\s*-/.test(x)).map((x) => x.split("|").slice(1, -1).map((c) => c.trim())).slice(1);
  it("TC-C-01 A: 45행이 JSON targetExpressions와 글자까지 같음", () => {
    const a = rows(section("A."));
    expect(a).toHaveLength(45);
    for (const [id, n, en, ko] of a) expect(byId(id).targetExpressions[Number(n) - 1]).toEqual({ en, ko });
  });
  it("TC-C-02 B: closingPrompt 반영, 초급은 12단어 이하, 전 레슨에 작별 인사 없음", () => {
    const b = rows(section("B."));
    expect(b.map((r) => r[0]).sort()).toEqual(["ADV-BIZ-01", "BEG-DAY-01", "BEG-TRV-01"]);
    for (const [id, p] of b) expect(byId(id).scenario.closingPrompt).toBe(p);
    for (const l of lessons) {
      expect(l.scenario.closingPrompt).not.toMatch(/\b(bye|goodbye|take care|have a (good|great|nice))\b/i);
      if (l.level === "BEG") expect(l.scenario.closingPrompt.split(/\s+/).length).toBeLessThanOrEqual(12);
    }
  });
  it("TC-C-03 C: 모범 대화가 패치와 같고 AI가 먼저, 사용자는 모두 You, 질문으로 끝나지 않음", () => {
    let total = 0;
    for (const part of section("C.").split(/^### C\. /m).slice(1)) {
      const id = part.split("\n")[0].trim();
      const r = rows(part);
      total += r.length;
      expect(byId(id).modelDialogue.map((d) => [d.speaker, d.en, d.ko])).toEqual(r.map((x) => x.slice(1)));
    }
    expect(total).toBe(66);
    for (const l of lessons) {
      const d = l.modelDialogue;
      expect(d[0].speaker).not.toBe("You");
      expect(new Set(d.map((x) => x.speaker))).toEqual(new Set([d[0].speaker, "You"]));
      expect(d[d.length - 1].en).not.toMatch(/\?$/);
      expect(d.length).toBeGreaterThanOrEqual(4);
      expect(d.length).toBeLessThanOrEqual(8);
    }
  });
  it.each([
    ["ko 없음", (l: any) => delete l.targetExpressions[0].ko],
    ["ko에 한글 없음", (l: any) => (l.targetExpressions[0].ko = "hello")],
    ["문장에 없는 wildcard", (l: any) => (l.shadowing[0].wildcards = ["Zebra"])],
    ["질문으로 끝나는 모범 대화", (l: any) => (l.modelDialogue[l.modelDialogue.length - 1].en = "Really?")],
    ["aiRules에 마무리를 유도", (l: any) => l.scenario.aiRules.push("AI가 마무리를 유도한다")],
  ])("TC-C-04 오류: %s → 검증 실패", (_n, mut) => {
    const f = clone(files);
    mut(f.lessons["INT-TRV-01"]);
    expect(validateContent(f).length).toBeGreaterThan(0);
  });
});

describe("TC-018-2x 연속 인식 (ADR-012, REQ-018)", () => {
  const stopFn = () => (SrMock as any).ExpoSpeechRecognitionModule.stop as jest.Mock;
  const res = (t: string, isFinal: boolean) => SrMock.__emit("result", { isFinal, results: t ? [{ transcript: t }] : [] });
  let h: { onFinal: jest.Mock; onError: jest.Mock; onInterim: jest.Mock };
  beforeEach(() => { jest.useFakeTimers(); jest.clearAllMocks(); h = { onFinal: jest.fn(), onError: jest.fn(), onInterim: jest.fn() }; });
  afterEach(() => jest.useRealTimers());
  it("TC-018-20 iOS 18 형식: 쉬었다 말한 조각(앞 공백)이 한 문장으로, 끝의 빈 final은 무시", () => {
    new DeviceStt().listen(h);
    res("I'd like", false); res("I'd like to", true); res(" change", false); res(" change rooms", true); res("", true);
    SrMock.__emit("end");
    expect(h.onFinal).toHaveBeenCalledTimes(1);
    expect(h.onFinal.mock.calls[0][0]).toBe("I'd like to change rooms");
  });
  it("TC-018-21 final 없이 끝나도 중간 결과를 잃지 않음", () => {
    new DeviceStt().listen(h);
    res("hello there", false);
    SrMock.__emit("end");
    expect(h.onFinal.mock.calls[0][0]).toBe("hello there");
  });
  it("TC-018-22 경계: 말한 뒤 2.9초 쉬어도 안 끊기고 3초에 종료", () => {
    new DeviceStt().listen(h, { endSilenceMs: VOICE_END_SILENCE_MS });
    res("well", false);
    jest.advanceTimersByTime(2900);
    expect(stopFn()).not.toHaveBeenCalled();
    res("well I", false);
    jest.advanceTimersByTime(2999);
    expect(stopFn()).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(stopFn()).toHaveBeenCalledTimes(1);
  });
  it("TC-018-23 오류: NETWORK 오류 뒤 end가 와도 onError 1회, onFinal 0회", () => {
    new DeviceStt().listen(h);
    SrMock.__emit("error", { error: "network" });
    SrMock.__emit("end");
    expect(h.onError.mock.calls).toEqual([["NETWORK"]]);
    expect(h.onFinal).not.toHaveBeenCalled();
  });
  it("TC-005-20 TTS 안전 타임아웃: 레슨 모든 문장에서 0.75x 발화 예상 시간(단어당 0.6초)보다 김", () => {
    for (const l of lessons) for (const d of [...l.modelDialogue, ...l.shadowing]) {
      const n = d.en.split(/\s+/).length;
      expect(ttsTimeoutMs(d.en, 0.75)).toBeGreaterThan(n * 600 + 3000);
    }
    expect(new DeviceTts()).toBeTruthy();
  });
});

describe("TC-002-2x 설정 정책 (ISS-005, REQ-002·016)", () => {
  beforeEach(() => { resetDbs(); useSettingsStore.getState().reset(); });
  it("TC-002-20 화면이 쓰는 스토어 경로: 직접 고른 값은 유지, 안 고른 값은 새 레벨 기본값", async () => {
    const { repos } = await freshRepos();
    const st = useSettingsStore.getState;
    await st().setLevel(repos.settings, "INT");
    await st().update(repos.settings, "ttsRate", 0.75);
    await st().setLevel(repos.settings, "ADV");
    expect(st().settings).toMatchObject({ level: "ADV", ttsRate: 0.75, koreanHelp: false });
    await st().update(repos.settings, "koreanHelp", true);
    await st().setLevel(repos.settings, "BEG");
    expect(st().settings).toMatchObject({ ttsRate: 0.75, koreanHelp: true });
    expect(await repos.settings.getAll()).toEqual(st().settings);
  });
  it("TC-002-21 경계: 기본값으로 되돌리면 다시 레벨을 따라감", async () => {
    const { repos } = await freshRepos();
    const st = useSettingsStore.getState;
    await st().setLevel(repos.settings, "INT");
    await st().update(repos.settings, "koreanHelp", false);
    await st().update(repos.settings, "koreanHelp", true);
    await st().setLevel(repos.settings, "ADV");
    expect(st().settings.koreanHelp).toBe(false);
  });
});

it("TC-004-20 createNav: 홈만 dismissTo, 나머지는 replace/push/back", () => {
  const r = { push: jest.fn(), replace: jest.fn(), dismissTo: jest.fn(), back: jest.fn() };
  const n = createNav(r);
  n.replace("/"); n.replace("/onboarding"); n.push("/settings"); n.back();
  expect([r.dismissTo.mock.calls, r.replace.mock.calls, r.push.mock.calls, r.back.mock.calls.length]).toEqual([[["/"]], [["/onboarding"]], [["/settings"]], 1]);
});
