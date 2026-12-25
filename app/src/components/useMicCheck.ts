import { useCallback, useEffect, useRef, useState } from "react";
import { useServices } from "../services/context";
import { MicIssue, tryCheckMic } from "./MicPermissionModal";

/** checking: 확인 중 / ok: 바로 듣기 가능 / recheck: 문제가 있거나 모름 → 누를 때 다시 확인 (iter-04 ADR-027) */
export type MicState = "checking" | "ok" | "recheck";
type Snapshot = { state: MicState; issue: MicIssue | null; persist: boolean };

/** 마이크가 필요한 화면(S07·S10)의 권한·지원 확인 */
export function useMicCheck() {
  const s = useServices();
  const [snap, setSnap] = useState<Snapshot>({ state: "checking", issue: null, persist: false });
  /** 진행 중인 확인의 순번. 화면이 사라지면 늘려서 결과를 버린다 */
  const seq = useRef(0);
  /** 확인이 끝나면 부를 일 (버튼으로 시작한 확인만) */
  const pending = useRef<((persist: boolean) => void) | null>(null);

  const check = useCallback(async () => {
    const my = ++seq.current;
    const byUser = pending.current !== null;
    let issue = await tryCheckMic(s.stt, s.isOnline);
    let persist = false;
    if (!issue) {
      try {
        persist = (await s.stt.capabilities()).persist;
      } catch {
        issue = "CHECK_FAILED";
      }
    }
    if (my !== seq.current) return;
    const then = pending.current;
    pending.current = null;
    // 진입 때의 확인 실패와 그만둔 확인은 안내하지 않는다. 다음에 누르면 다시 확인한다
    const quiet = byUser ? then === null : issue === "CHECK_FAILED";
    setSnap((p) => ({ state: issue ? "recheck" : "ok", issue: quiet ? null : issue, persist: issue ? p.persist : persist }));
    if (!issue) then?.(persist);
  }, [s]);

  useEffect(() => {
    void check();
    return () => {
      seq.current++;
      pending.current = null;
    };
  }, [check]);

  return {
    ...snap,
    /** 듣고 있지 않을 때의 말하기 버튼 모양. 문제가 있었으면 빗금이고 누르면 다시 확인한다 */
    button: ({ checking: "checking", ok: "idle", recheck: "unavailable" } as const)[snap.state],
    /** ok면 바로, recheck면 확인한 뒤 then 을 부른다. persist 는 방금 확인한 값 */
    run(then: (persist: boolean) => void) {
      if (snap.state === "ok") return then(snap.persist);
      if (snap.state === "checking" || pending.current) return;
      pending.current = then;
      setSnap((p) => ({ ...p, state: "checking", issue: null }));
      void check();
    },
    /** 확인 중이던 run 을 버린다 (문장 이동 등) */
    cancel() {
      pending.current = null;
    },
    /** 듣기 오류 → 안내 창 + 다시 확인 필요 */
    report(issue: MicIssue) {
      setSnap((p) => ({ ...p, state: "recheck", issue }));
    },
    /** 안내 창 닫기. state 는 그대로라 다음에 누르면 다시 확인한다 */
    close() {
      setSnap((p) => ({ ...p, issue: null }));
    },
  };
}
