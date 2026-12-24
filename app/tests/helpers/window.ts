// 화면 크기 제어 (폰/태블릿 레이아웃 테스트). 테스트 파일 맨 위에서 import 한다.
export const windowSize = { width: 390, height: 844 };
jest.mock("react-native/Libraries/Utilities/useWindowDimensions", () => ({
  __esModule: true,
  default: () => ({ ...require("./window").windowSize, scale: 2, fontScale: 1 }),
}));
export function setWindow(width: number, height: number) {
  windowSize.width = width;
  windowSize.height = height;
}
