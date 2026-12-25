// S15 마이크·음성 인식 안내 (REQ-018): 원인별 문구
import React from "react";
import { Modal, View } from "react-native";
import { ko } from "../i18n/ko";
import { Button, H2, P, theme } from "./ui";

export type MicIssue = "PERMISSION_DENIED" | "NOT_SUPPORTED" | "OFFLINE_REMOTE" | "CHECK_FAILED";

export function MicPermissionModal({ issue, onClose, onOpenSettings, onTextFallback }: {
  issue: MicIssue | null; onClose(): void; onOpenSettings(): void; onTextFallback?: () => void;
}) {
  if (!issue) return null;
  const t =
    issue === "PERMISSION_DENIED" ? { title: ko.mic.deniedTitle, body: ko.mic.deniedBody }
    : issue === "NOT_SUPPORTED" ? { title: ko.mic.notSupportedTitle, body: ko.mic.notSupportedBody }
    : issue === "CHECK_FAILED" ? { title: ko.mic.checkFailedTitle, body: ko.mic.checkFailedBody }
    : { title: ko.mic.offlineTitle, body: ko.mic.offlineBody };
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose} supportedOrientations={["portrait", "landscape"]}>
      <View style={{ flex: 1, backgroundColor: "#0006", justifyContent: "center", padding: 24 }}>
        <View testID={`mic-modal-${issue}`} style={{ backgroundColor: theme.bg, borderRadius: 12, padding: 20, gap: 12, maxWidth: 520, width: "100%", alignSelf: "center" }}>
          <H2>{t.title}</H2>
          <P>{t.body}</P>
          {issue === "PERMISSION_DENIED" && <Button label={ko.mic.openSettings} onPress={onOpenSettings} />}
          {onTextFallback && issue !== "CHECK_FAILED" && <Button kind="secondary" label={ko.mic.continueText} onPress={onTextFallback} />}
          <Button kind="secondary" label={ko.common.close} onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

type MicProbe = { permission(): Promise<string>; requestPermission(): Promise<string>; capabilities(): Promise<{ available: boolean; onDevice: boolean }> };

/** 마이크가 필요한 화면 진입 시 권한·지원 여부 확인 → 문제 있으면 원인 반환 */
export async function checkMic(stt: MicProbe, isOnline: () => Promise<boolean>): Promise<MicIssue | null> {
  let p = await stt.permission();
  if (p === "undetermined") p = await stt.requestPermission();
  if (p !== "granted") return "PERMISSION_DENIED";
  const c = await stt.capabilities();
  if (!c.available) return "NOT_SUPPORTED";
  if (!c.onDevice && !(await isOnline())) return "OFFLINE_REMOTE";
  return null;
}

/** checkMic 과 같지만 예외를 CHECK_FAILED 로 돌려준다 (iter-04 ADR-027) */
export async function tryCheckMic(stt: MicProbe, isOnline: () => Promise<boolean>): Promise<MicIssue | null> {
  try {
    return await checkMic(stt, isOnline);
  } catch {
    return "CHECK_FAILED";
  }
}
