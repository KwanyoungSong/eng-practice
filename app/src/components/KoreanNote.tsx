// 한국어 설명 표시 규칙 (iter-02 §4.3, ISS-019): koreanHelp 가 켜져 있거나 그 항목의 "한국어로 설명"을 눌렀으면 표시. 레벨은 보지 않는다.
import React, { useState } from "react";
import { ko } from "../i18n/ko";
import { useSettingsStore } from "../state/settingsStore";
import { Button, P } from "./ui";

export function KoreanNote({ text, testID, textTestID, open = false, onOpen }: {
  text: string;
  /** 버튼 testID */
  testID: string;
  textTestID?: string;
  /** 화면이 열림 상태를 기억해야 할 때 (태블릿에서 카드를 바꿨다가 돌아오는 경우) */
  open?: boolean;
  onOpen?(): void;
}) {
  const koreanHelp = useSettingsStore((x) => x.settings.koreanHelp);
  const [pressed, setPressed] = useState(false);
  if (!text) return null;
  if (koreanHelp || open || pressed) return <P testID={textTestID}>{text}</P>;
  return <Button kind="secondary" testID={testID} label={ko.feedback.explainKo} onPress={() => { setPressed(true); onOpen?.(); }} />;
}
