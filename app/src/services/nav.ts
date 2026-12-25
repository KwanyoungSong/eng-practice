// 라우터 연결 (iter-02 ADR-014). 화면은 Nav 만 알고 라우터를 모른다.
import type { Nav } from "./context";

export interface RouterLike {
  push(p: never): void;
  replace(p: never): void;
  dismissTo(p: never): void;
  back(): void;
}

export const createNav = (router: RouterLike): Nav => ({
  push: (p) => router.push(p as never),
  // 홈은 이미 스택 아래에 있으므로 replace 하면 두 겹이 된다 → 홈까지 걷어 낸다
  replace: (p) => (p === "/" ? router.dismissTo("/" as never) : router.replace(p as never)),
  back: () => router.back(),
});
