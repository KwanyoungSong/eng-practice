// 네이티브 모듈 목 (TASK-005). expo-speech / expo-speech-recognition / expo-sqlite 는 package.json moduleNameMapper → tests/mocks/*.
// 실제 기기 동작은 tests/manual/device-checklist.md에서 확인한다.
jest.mock("expo-network", () => ({
  getNetworkStateAsync: jest.fn(async () => ({ isConnected: true, isInternetReachable: true })),
  addNetworkStateListener: jest.fn(() => ({ remove: jest.fn() })),
}));
jest.mock("expo-audio", () => ({
  createAudioPlayer: jest.fn(() => ({ play: jest.fn(), pause: jest.fn(), remove: jest.fn() })),
}));
