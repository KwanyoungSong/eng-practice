import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";

/** 화면에 돌아온 횟수 (iter-02 §4.2). 첫 진입은 0을 유지해 두 번 불러오지 않는다. 라우트 파일이 화면의 focusKey 로 넘긴다 */
export function useFocusKey(): number {
  const [key, setKey] = useState(0);
  const first = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (first.current) first.current = false;
      else setKey((k) => k + 1);
    }, []),
  );
  return key;
}
