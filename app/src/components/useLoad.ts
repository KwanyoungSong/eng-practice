import { DependencyList, useCallback, useEffect, useState } from "react";

/** 비동기 데이터 로드 (화면 진입 시 1회 + reload) */
export function useLoad<T>(fn: () => Promise<T>, deps: DependencyList): { data: T | undefined; reload(): Promise<void> } {
  const [data, setData] = useState<T>();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fn, deps);
  const reload = useCallback(async () => setData(await run()), [run]);
  useEffect(() => {
    let alive = true;
    run().then((d) => alive && setData(d));
    return () => {
      alive = false;
    };
  }, [run]);
  return { data, reload };
}
