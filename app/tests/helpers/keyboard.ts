// 화면 키보드 제어: Keyboard 구독을 가로채 테스트가 표시·숨김을 알린다
import { act } from "@testing-library/react-native";
import { Keyboard } from "react-native";

export function fakeKeyboard() {
  let visible = false;
  const cbs = new Map<string, Set<(e: any) => void>>();
  jest.spyOn(Keyboard, "isVisible").mockImplementation(() => visible);
  jest.spyOn(Keyboard, "addListener").mockImplementation(((ev: string, cb: any) => {
    if (!cbs.has(ev)) cbs.set(ev, new Set());
    cbs.get(ev)!.add(cb);
    return { remove: () => cbs.get(ev)!.delete(cb) };
  }) as any);
  const set = (v: boolean) =>
    act(async () => {
      visible = v;
      cbs.get(v ? "keyboardWillShow" : "keyboardWillHide")?.forEach((cb) => cb({ duration: 0, easing: "keyboard", endCoordinates: { screenX: 0, screenY: 195, width: 852, height: 198 } }));
    });
  /** 애니메이션이 끝났다는 알림 (keyboardDidShow / keyboardDidHide) */
  const settle = () => act(async () => cbs.get(visible ? "keyboardDidShow" : "keyboardDidHide")?.forEach((cb) => cb({})));
  const dismiss = jest.spyOn(Keyboard, "dismiss").mockImplementation(() => {});
  return { show: () => set(true), hide: () => set(false), settle, dismiss, listeners: () => [...cbs.values()].reduce((n, s) => n + s.size, 0) };
}
