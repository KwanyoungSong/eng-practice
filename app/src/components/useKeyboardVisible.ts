import { useEffect, useState } from "react";
import { Keyboard } from "react-native";

/** 화면 키보드가 올라와 있는가 (iter-04 30-design §4.2) */
export function useKeyboardVisible(): boolean {
  const [visible, setVisible] = useState(() => Keyboard.isVisible());
  useEffect(() => {
    const subs = [Keyboard.addListener("keyboardWillShow", () => setVisible(true)), Keyboard.addListener("keyboardWillHide", () => setVisible(false))];
    return () => subs.forEach((s) => s.remove());
  }, []);
  return visible;
}
