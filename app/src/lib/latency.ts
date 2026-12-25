// TASK-046 지연 계측 (개발 빌드 전용, 메모리만 — 저장·전송 안 함, NFR-03)
export function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const a = [...xs].sort((x, y) => x - y);
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}
/** nearest-rank 90 백분위 */
export function p90(xs: number[]): number | null {
  if (!xs.length) return null;
  const a = [...xs].sort((x, y) => x - y);
  return a[Math.max(0, Math.ceil(0.9 * a.length) - 1)];
}

export class LatencyRecorder {
  private start: number | null = null;
  /** 일부러 둔 시간 (대화 간격). 잰 값에서 뺀다 (iter-05 §4.5) */
  private excluded = 0;
  readonly samples: number[] = [];
  constructor(private now: () => number = () => Date.now()) {}
  /** 앱의 시계에 맞춘다 */
  useClock(now: () => number) {
    this.now = now;
  }
  speechEnd() {
    this.start = this.now();
    this.excluded = 0;
  }
  exclude(ms: number) {
    this.excluded += ms;
  }
  /** 재지 않을 턴 (텍스트·고친 발화·오류·끝내기) */
  cancel() {
    this.start = null;
  }
  get pending() {
    return this.start !== null;
  }
  ttsStart() {
    if (this.start === null) return;
    this.samples.push(this.now() - this.start - this.excluded);
    this.start = null;
  }
  stats() {
    return { n: this.samples.length, median: median(this.samples), p90: p90(this.samples) };
  }
}

/** 앱 실행 동안 공유 (개발 메뉴 표시용) */
export const turnLatency = new LatencyRecorder();
