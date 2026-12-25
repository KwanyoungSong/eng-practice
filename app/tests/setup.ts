// 네이티브 모듈 목 (TASK-005). expo-speech / expo-speech-recognition / expo-sqlite 는 package.json moduleNameMapper → tests/mocks/*.
// 실제 기기 동작은 tests/manual/device-checklist.md에서 확인한다.
jest.mock("expo-network", () => ({
  getNetworkStateAsync: jest.fn(async () => ({ isConnected: true, isInternetReachable: true })),
  addNetworkStateListener: jest.fn(() => ({ remove: jest.fn() })),
}));
jest.mock("expo-audio", () => ({
  createAudioPlayer: jest.fn(() => ({ play: jest.fn(), pause: jest.fn(), replace: jest.fn(), remove: jest.fn() })),
  setAudioModeAsync: jest.fn(async () => {}),
}));
// SF Symbols 는 네이티브 뷰다. 이름(props.name.ios)을 확인할 수 있게 빈 요소로 둔다
jest.mock("expo-symbols", () => ({ SymbolView: "SymbolView" }));
