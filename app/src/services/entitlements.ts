// 결제 연동 지점 (30-design §8). 이번 반복: 모두 free 고정
export interface Entitlements {
  tier(): "free" | "premium";
  canUse(feature: "roleplay" | "pronunciation" | "realtime"): boolean;
}
export const FreeEntitlements: Entitlements = {
  tier: () => "free",
  canUse: (f) => f === "roleplay",
};
