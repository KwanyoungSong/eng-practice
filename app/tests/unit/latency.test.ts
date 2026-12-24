// TASK-046 중간값·p90
import { LatencyRecorder, median, p90 } from "../../src/lib/latency";

it("median / p90", () => {
  expect(median([])).toBeNull();
  expect(median([3, 1, 2])).toBe(2);
  expect(median([4, 1, 2, 3])).toBe(2.5);
  const ten = [1200, 900, 3000, 2500, 1800, 4000, 2200, 1500, 5200, 2800];
  expect(median(ten)).toBe(2350);
  expect(p90(ten)).toBe(4000);
  expect(p90([7])).toBe(7);
});
it("LatencyRecorder: speechEnd→ttsStart", () => {
  let t = 0;
  const r = new LatencyRecorder(() => t);
  r.speechEnd(); t = 1500; r.ttsStart();
  r.ttsStart(); // 짝 없는 ttsStart 무시
  r.speechEnd(); t = 4500; r.ttsStart();
  expect(r.stats()).toEqual({ n: 2, median: 2250, p90: 3000 });
});
