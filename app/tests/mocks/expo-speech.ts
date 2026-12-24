// expo-speech 목: speak 호출 기록, 테스트가 __finishCurrent()로 onDone을 발생시킨다
export interface SpokenCall { text: string; options: any }
export const __calls: SpokenCall[] = [];
let current: SpokenCall | null = null;
export const __voices = [
  { identifier: "en-us-1", name: "Samantha", language: "en-US", quality: "Default" },
  { identifier: "en-gb-1", name: "Daniel", language: "en-GB", quality: "Enhanced" },
  { identifier: "ko-kr-1", name: "Yuna", language: "ko-KR", quality: "Default" },
];
export const speak = jest.fn((text: string, options: any = {}) => {
  current = { text, options };
  __calls.push(current);
  options.onStart?.();
});
export const stop = jest.fn(async () => {
  const c = current;
  current = null;
  c?.options.onStopped?.();
});
export const getAvailableVoicesAsync = jest.fn(async () => __voices);
export const isSpeakingAsync = jest.fn(async () => current !== null);
export function __finishCurrent() {
  const c = current;
  current = null;
  c?.options.onDone?.();
}
export function __reset() {
  __calls.length = 0;
  current = null;
  speak.mockClear();
  stop.mockClear();
}
