import { useEffect, useState } from "react";
import { useServices } from "../services/context";
import { checkMic, MicIssue } from "./MicPermissionModal";

/** 마이크가 필요한 화면 진입 시 권한·지원 확인 (S15 표시 여부) */
export function useMicCheck() {
  const s = useServices();
  const [issue, setIssue] = useState<MicIssue | null>(null);
  const [checked, setChecked] = useState(false);
  const [persist, setPersist] = useState(false);
  useEffect(() => {
    let alive = true;
    (async () => {
      const i = await checkMic(s.stt, s.isOnline);
      const caps = await s.stt.capabilities();
      if (!alive) return;
      setIssue(i);
      setPersist(caps.persist);
      setChecked(true);
    })();
    return () => {
      alive = false;
    };
  }, [s]);
  return { issue, setIssue, checked, persist, micOk: checked && issue === null };
}
