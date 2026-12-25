import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { useServices } from "../services/context";

/** 연결 상태 (iter-04 ADR-030): 구독하고, 앱이 앞으로 돌아오면 다시 확인한다. 처음 값은 true */
export function useOnline(): boolean {
  const s = useServices();
  const [online, setOnline] = useState(true);
  useEffect(() => {
    /** 늦게 끝난 확인이 더 새로운 알림을 덮지 않게 한다. 화면이 사라질 때도 늘린다 */
    let seq = 0;
    const refresh = () => {
      const my = ++seq;
      s.isOnline().then(
        (o) => my === seq && setOnline(o),
        () => {}, // 확인하지 못하면 지금 값을 유지한다
      );
    };
    const off = s.onOnlineChange((o) => {
      seq++;
      setOnline(o);
    });
    const app = AppState.addEventListener("change", (st) => {
      if (st === "active") refresh();
    });
    refresh();
    return () => {
      seq++;
      off();
      app.remove();
    };
  }, [s]);
  return online;
}
