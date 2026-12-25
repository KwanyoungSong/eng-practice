// 시계 (iter-05 ADR-040, 30-design §8.1). 시간에 따른 동작은 이것으로만 잰다 → 테스트는 FakeClock 으로 움직인다.
export interface Clock {
  now(): number;
  /** ms 뒤에 cb 를 한 번 부른다. 돌려준 함수로 취소한다 */
  after(ms: number, cb: () => void): () => void;
}

export const realClock: Clock = {
  now: () => Date.now(),
  after: (ms, cb) => {
    const t = setTimeout(cb, ms);
    return () => clearTimeout(t);
  },
};
