import React from "react";
import { ko } from "../i18n/ko";
import { useLessonSession } from "../state/lessonSession";
import { Segmented } from "./ui";

/** REQ-007: 0.75x / 1.0x, 같은 레슨 안에서 유지 (lessonSession.rate) */
export function SpeedToggle() {
  const rate = useLessonSession((x) => x.rate);
  const setRate = useLessonSession((x) => x.setRate);
  return (
    <Segmented<"0.75" | "1">
      testIDPrefix="speed"
      value={rate === 0.75 ? "0.75" : "1"}
      onChange={(v) => setRate(v === "0.75" ? 0.75 : 1.0)}
      options={[{ value: "0.75", label: `${ko.listen.speed} 0.75x` }, { value: "1", label: `${ko.listen.speed} 1.0x` }]}
    />
  );
}
