// S01 시작·개인정보 안내 (REQ-017, NFR-05e): 안내 → 확인 → 마이크 권한 요청 → 진단/건너뛰기
import React, { useState } from "react";
import { ko } from "../i18n/ko";
import { useServices } from "../services/context";
import { useSettingsStore } from "../state/settingsStore";
import { Button, H1, H2, P, Screen } from "../components/ui";
import { MicPermissionModal } from "../components/MicPermissionModal";

export const PRIVACY_NOTICE_VERSION = "1";

export function PrivacyNotice() {
  return (
    <>
      <H2>{ko.onboarding.dataTitle}</H2>
      <P testID="notice-recording">• {ko.onboarding.noticeRecording}</P>
      <P testID="notice-text-only">• {ko.onboarding.noticeTextOnly}</P>
      <P testID="notice-free-ai">• {ko.onboarding.noticeFreeAi}</P>
      <P testID="notice-remote-stt">• {ko.onboarding.noticeRemoteStt}</P>
    </>
  );
}

export function OnboardingScreen() {
  const s = useServices();
  const update = useSettingsStore((x) => x.update);
  const [phase, setPhase] = useState<"notice" | "choose">("notice");
  const [denied, setDenied] = useState(false);

  const confirm = async () => {
    await update(s.repos.settings, "privacyNoticeVersion", PRIVACY_NOTICE_VERSION);
    // 안내를 확인한 뒤에만 권한을 요청한다 (REQ-017)
    const p = await s.stt.requestPermission();
    if (p !== "granted") setDenied(true);
    setPhase("choose");
  };

  return (
    <Screen maxWidth={640}>
      <H1>{ko.onboarding.title}</H1>
      <P>{ko.onboarding.intro}</P>
      <PrivacyNotice />
      {phase === "notice" ? (
        <Button label={ko.onboarding.confirm} onPress={confirm} testID="onboarding-confirm" />
      ) : (
        <>
          <H2>{ko.onboarding.afterTitle}</H2>
          <Button label={ko.onboarding.toDiagnosis} onPress={() => s.nav.push("/diagnosis")} />
          <Button kind="secondary" label={ko.onboarding.skip} onPress={() => s.nav.push("/level")} />
        </>
      )}
      <MicPermissionModal issue={denied ? "PERMISSION_DENIED" : null} onClose={() => setDenied(false)} onOpenSettings={s.openSettings} />
    </Screen>
  );
}

/** 첫 실행 게이트: onboarded=false 면 /onboarding */
export const needsOnboarding = (st: { onboarded: boolean; level: string | null }) => !st.onboarded || !st.level;
