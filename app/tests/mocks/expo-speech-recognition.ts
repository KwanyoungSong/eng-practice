// expo-speech-recognition 목: 이벤트를 테스트가 __emit()으로 발생시킨다
type Cb = (e: any) => void;
const listeners = new Map<string, Set<Cb>>();
export const __state = {
  granted: true,
  canAskAgain: true,
  onDevice: true,
  recording: true,
  available: true,
  lastOptions: null as any,
  running: false,
};
export function __emit(event: string, payload: any = null) {
  for (const cb of [...(listeners.get(event) ?? [])]) cb(payload);
}
export function __reset() {
  listeners.clear();
  Object.assign(__state, { granted: true, canAskAgain: true, onDevice: true, recording: true, available: true, lastOptions: null, running: false });
  ExpoSpeechRecognitionModule.start.mockClear();
  ExpoSpeechRecognitionModule.stop.mockClear();
  ExpoSpeechRecognitionModule.requestPermissionsAsync.mockClear();
}
const perm = () => ({ granted: __state.granted, canAskAgain: __state.canAskAgain, status: __state.granted ? "granted" : "denied", expires: "never" });
export const ExpoSpeechRecognitionModule = {
  start: jest.fn((o: any) => { __state.lastOptions = o; __state.running = true; }),
  stop: jest.fn(() => { if (__state.running) { __state.running = false; __emit("end"); } }),
  abort: jest.fn(() => { __state.running = false; __emit("end"); }),
  requestPermissionsAsync: jest.fn(async () => perm()),
  getPermissionsAsync: jest.fn(async () => perm()),
  supportsOnDeviceRecognition: jest.fn(() => __state.onDevice),
  supportsRecording: jest.fn(() => __state.recording),
  isRecognitionAvailable: jest.fn(() => __state.available),
  addListener: jest.fn((event: string, cb: Cb) => {
    if (!listeners.has(event)) listeners.set(event, new Set());
    listeners.get(event)!.add(cb);
    return { remove: () => listeners.get(event)?.delete(cb) };
  }),
};
