// TASK-011 normalize (≥15) / TASK-012 align (≥12)
import { applyAliases, basicTokens, normalizeTokens, targetTokens } from "../../src/lib/compare/normalize";
import { alignTokens, compareSentence, splitSentence, THRESHOLDS, verdictOf } from "../../src/lib/compare/align";
import { compareHintsFor } from "../../src/lib/compare/hints";
import { BundledContentSource } from "../../src/content/source";

const A512 = { "512": ["five twelve", "five one two", "five hundred twelve", "five hundred and twelve"] };

describe("normalize", () => {
  it.each([
    ["Hello, World!", ["hello", "world"]],
    ["HELLO world", ["hello", "world"]],
    ["Hi... there?", ["hi", "there"]],
    ["It's — fine", ["it", "is", "fine"]],
    ["isn't", ["is", "not"]],
    ["is not", ["is", "not"]],
    ["I'd like", ["i", "would", "like"]],
    ["that'll work", ["that", "will", "work"]],
    ["doesn’t fit", ["does", "not", "fit"]], // 둥근 아포스트로피
    ["can't", ["can", "not"]],
    ["cannot", ["can", "not"]],
    ["two-year", ["two", "year"]],
    ["52,000", ["52000"]],
    ["10:40", ["1040"]],
    ["  spaced   out  ", ["spaced", "out"]],
    ["Let's go", ["let", "us", "go"]],
  ])("normalizeTokens(%j)", (input, expected) => expect(normalizeTokens(input)).toEqual(expected));

  it("512 = five twelve (alias)", () => {
    expect(normalizeTokens("I'm in room five twelve", A512)).toEqual(["i", "am", "in", "room", "512"]);
    expect(normalizeTokens("room five hundred and twelve", A512)).toEqual(["room", "512"]);
    expect(normalizeTokens("room 512", A512)).toEqual(["room", "512"]);
  });
  it("alias 키가 여러 단어여도 치환", () => {
    expect(applyAliases(basicTokens("about 52,000"), { "fifty-two thousand": ["52,000"] })).toEqual(["about", "fifty", "two", "thousand"]);
  });
  it("alias는 축약형 동치보다 먼저 (we had → we'd → we would)", () => {
    expect(normalizeTokens("we had budgeted", { "we'd": ["we had"] })).toEqual(["we", "would", "budgeted"]);
  });
  it("targetTokens: 화면 단어 위치 유지", () => {
    const t = targetTokens("It isn't working.");
    expect(t.display).toEqual(["It", "isn't", "working."]);
    expect(t.tokens.map((x) => x.displayIndex)).toEqual([0, 1, 1, 2]);
  });
});

describe("align / compare", () => {
  const T = "The air conditioner isn't working.";
  it("완전 일치 100 pass", () => {
    const r = compareSentence(T, "the air conditioner is not working");
    expect(r.score).toBe(100);
    expect(r.verdict).toBe("pass");
    expect(r.words.every((w) => w.status === "match")).toBe(true);
  });
  it("빈 인식은 0 retry, 모든 단어 missing", () => {
    const r = compareSentence(T, "");
    expect(r.score).toBe(0);
    expect(r.verdict).toBe("retry");
    expect(r.words.every((w) => w.status === "missing")).toBe(true);
  });
  it("경계값 80/79/60/59", () => {
    expect(verdictOf(80)).toBe("pass");
    expect(verdictOf(79)).toBe("almost");
    expect(verdictOf(60)).toBe("almost");
    expect(verdictOf(59)).toBe("retry");
    expect(THRESHOLDS).toEqual({ pass: 80, almost: 60 });
  });
  it("10단어 중 8개 일치 = 80 pass, 6개 = 60 almost, 5개 = 50 retry", () => {
    const t = "one two three four five six seven eight nine ten";
    expect(compareSentence(t, "one two three four five six seven eight").score).toBe(80);
    expect(compareSentence(t, "one two three four five six").verdict).toBe("almost");
    expect(compareSentence(t, "one two three four five").verdict).toBe("retry");
  });
  it("다른 단어는 substituted, 빠진 단어는 missing, 추가는 extra", () => {
    const r = compareSentence("I have one bag to check.", "I have two bag check please");
    expect(r.words.find((w) => w.text === "one")!.status).toBe("substituted");
    expect(r.words.find((w) => w.text === "to")!.status).toBe("missing");
    expect(r.extra).toEqual(["please"]);
  });
  it("축약형 하나가 반만 맞으면 그 단어는 substituted", () => {
    const r = compareSentence("It isn't working.", "it is now working");
    expect(r.words[1]).toEqual({ text: "isn't", status: "substituted" });
    expect(r.score).toBe(75);
  });
  it("숫자 alias 적용 후 일치", () => {
    const r = compareSentence("Hi, I'm in room 512, and there's a problem with my room.", "hi i'm in room five twelve and there's a problem with my room", A512);
    expect(r.score).toBe(100);
  });
  it("대소문자·문장부호 무시", () => {
    expect(compareSentence("Can I pay by card?", "CAN I PAY BY CARD").score).toBe(100);
  });
  it("어순이 바뀌면 일치율 하락", () => {
    expect(compareSentence("Can I pay by card?", "I can pay by card").score).toBeLessThan(100);
  });
  it("alignTokens 연산 수 = 편집 거리 경로", () => {
    expect(alignTokens(["a", "b", "c"], ["a", "x", "c", "d"])).toEqual(["match", "sub", "match", "ins"]);
  });
  it("splitSentence: 기본 절반, splitAt 지정", () => {
    expect(splitSentence("one two three four")).toEqual(["one two", "three four"]);
    expect(splitSentence("one two three four", 1)).toEqual(["one", "two three four"]);
  });
  it("50단어 문장 처리 < 50ms", () => {
    const t = Array.from({ length: 50 }, (_, i) => `word${i}`).join(" ");
    const r = Array.from({ length: 50 }, (_, i) => (i % 7 ? `word${i}` : "zzz")).join(" ");
    const t0 = performance.now();
    compareSentence(t, r);
    expect(performance.now() - t0).toBeLessThan(50);
  });
});

// TASK-059 와일드카드 (iter-02 30-design §5.4)
describe("wildcards", () => {
  const T = "I'm Jihoon from the marketing team.";
  const F = "I'm flying to Los Angeles.";
  const st = (r: ReturnType<typeof compareSentence>) => Object.fromEntries(r.words.map((w) => [w.text, w.status]));
  it("이름·도시 자리는 1~3단어면 무엇이든 100", () => {
    expect(compareSentence(T, "i'm minsu from the marketing team", undefined, ["Jihoon"]).score).toBe(100);
    expect(compareSentence(T, "i'm min su kim from the marketing team", undefined, ["Jihoon"]).score).toBe(100);
    expect(compareSentence(F, "i'm flying to seoul", undefined, ["Los Angeles"]).score).toBe(100);
    expect(compareSentence(F, "i'm flying to los angeles", undefined, ["Los Angeles"]).score).toBe(100);
  });
  it("짝이 없으면 구간 전체 missing, 옆 단어는 match", () => {
    const r = compareSentence(T, "i'm from the marketing team", undefined, ["Jihoon"]);
    expect(r.score).toBeLessThan(100);
    expect(st(r)).toMatchObject({ Jihoon: "missing", from: "match" });
    const c = compareSentence(F, "i'm flying to", undefined, ["Los Angeles"]);
    expect(st(c)).toMatchObject({ to: "match", Los: "missing", "Angeles.": "missing" });
  });
  it("4단어는 초과분이 extra, wildcards 없으면 100 미만", () => {
    expect(compareSentence(T, "i'm a b c d from the marketing team", undefined, ["Jihoon"]).extra).toHaveLength(1);
    expect(compareSentence(F, "i'm flying to seoul").score).toBeLessThan(100);
  });
  it("50단어 문장 50ms 미만", () => {
    const long = Array.from({ length: 50 }, (_, i) => `w${i}`).join(" ");
    const run = () => compareSentence(long, long.replace("w10 ", "x y "), undefined, ["w10", "w30"]).score;
    expect(run()).toBe(100);
    // 한 번 잰 값은 다른 작업의 부하에 흔들리므로 중간값으로 본다 (ISS-039)
    const ms = Array.from({ length: 7 }, () => {
      const t0 = performance.now();
      run();
      return performance.now() - t0;
    }).sort((a, b) => a - b);
    expect(ms[3]).toBeLessThan(50);
  });
  it("compareHintsFor: 따라 하기 문장이면 그 문장 힌트, 아니면 aliases 합집합", async () => {
    const src = new BundledContentSource();
    const beg = await src.getLesson("BEG-BIZ-01");
    expect(compareHintsFor(beg, "i'm jihoon from the marketing team")).toMatchObject({ wildcards: ["Jihoon"] });
    const adv = compareHintsFor(await src.getLesson("ADV-BIZ-01"), "Another sentence.");
    expect(Object.keys(adv.aliases!)).toEqual(expect.arrayContaining(["we'd", "upfront"]));
    expect(adv.wildcards).toBeUndefined();
  });
  it("문장에 없는 별칭 키는 인식 문장을 바꾸지 않음", async () => {
    const adv = compareHintsFor(await new BundledContentSource().getLesson("ADV-BIZ-01"), "I wish we had more time.");
    expect(compareSentence("I wish we had more time.", "i wish we had more time", adv.aliases).score).toBe(100);
  });
});
