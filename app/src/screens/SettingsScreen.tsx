// S14 설정 (REQ-016, 017, 002)
import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { ko } from "../i18n/ko";
import { useServices } from "../services/context";
import { useSettingsStore } from "../state/settingsStore";
import { useLessonSession } from "../state/lessonSession";
import { useConversationSession } from "../state/conversationSession";
import { LEVELS } from "../content/schema";
import { wipeAll } from "../data/db";
import { makeRepos } from "../data/repos";
import { useLoad } from "../components/useLoad";
import { Button, H1, H2, P, Screen, Segmented, theme, Toggle, TwoPane, useLayout } from "../components/ui";
import { PrivacyNotice } from "./OnboardingScreen";

const PREVIEW = "Hi, I'm in room 512, and there's a problem with my room.";

export function SettingsScreen() {
  const s = useServices();
  const layout = useLayout();
  const { settings, update, setLevel } = useSettingsStore();
  const { data: voices } = useLoad(() => s.tts.listVoices(), [s]);
  const [privacy, setPrivacy] = useState(false);
  const [wipeStep, setWipeStep] = useState(0);
  const repo = s.repos.settings;

  const wipe = async () => {
    const uid = await wipeAll(s.db);
    s.recordings.clear();
    s.setRepos(makeRepos(s.db, uid));
    useSettingsStore.getState().reset();
    useLessonSession.getState().reset();
    useConversationSession.getState().reset();
    s.nav.replace("/onboarding");
  };

  const prefs = (
    <Screen>
      <H1>{ko.settings.title}</H1>
      <H2>{ko.settings.level}</H2>
      <Segmented testIDPrefix="set-level" value={settings.level ?? "INT"} onChange={(v) => setLevel(repo, v)} options={LEVELS.map((l) => ({ value: l, label: ko.levels[l].name }))} />
      <H2>{ko.settings.rate}</H2>
      <Segmented testIDPrefix="set-rate" value={settings.ttsRate === 0.75 ? "0.75" : "1"} onChange={(v) => update(repo, "ttsRate", v === "0.75" ? 0.75 : 1.0)}
        options={[{ value: "0.75", label: "0.75x" }, { value: "1", label: "1.0x" }]} />
      <Toggle testID="set-subtitles" label={ko.settings.subtitles} value={settings.subtitlesDefault} onChange={(v) => update(repo, "subtitlesDefault", v)} />
      <Toggle testID="set-korean" label={ko.settings.koreanHelp} value={settings.koreanHelp} onChange={(v) => update(repo, "koreanHelp", v)} />
      <H2>{ko.settings.inputMode}</H2>
      <Segmented testIDPrefix="set-input" value={settings.inputMode} onChange={(v) => update(repo, "inputMode", v)}
        options={[{ value: "voice", label: ko.settings.voiceInput }, { value: "text", label: ko.settings.textInput }]} />
      <Button kind="secondary" testID="set-privacy" label={ko.settings.privacy} onPress={() => setPrivacy(!privacy)} />
      {privacy && <PrivacyNotice />}
      <H2>{ko.settings.wipe}</H2>
      {wipeStep === 0 && <Button kind="secondary" testID="set-wipe" label={ko.settings.wipe} onPress={() => setWipeStep(1)} />}
      {wipeStep > 0 && (
        <View testID={`set-wipe-confirm-${wipeStep}`} style={{ gap: 6, borderWidth: 1, borderColor: theme.retry, borderRadius: 10, padding: 10 }}>
          <P>{wipeStep === 1 ? ko.settings.wipeConfirm1 : ko.settings.wipeConfirm2}</P>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Button testID="set-wipe-yes" label={wipeStep === 1 ? ko.common.next : ko.settings.wipeDo} onPress={() => (wipeStep === 1 ? setWipeStep(2) : wipe())} />
            <Button kind="secondary" testID="set-wipe-no" label={ko.common.cancel} onPress={() => setWipeStep(0)} />
          </View>
        </View>
      )}
    </Screen>
  );
  const voicePane = (
    <Screen>
      <H2>{ko.settings.voice}</H2>
      {[{ id: null as string | null, name: ko.settings.voiceDefault, language: "" }, ...(voices ?? [])].map((v) => (
        <View key={v.id ?? "default"} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Pressable testID={`set-voice-${v.id ?? "default"}`} accessibilityRole="radio" accessibilityState={{ selected: settings.ttsVoiceId === v.id }}
            onPress={() => update(repo, "ttsVoiceId", v.id)} style={{ flex: 1, padding: 10, borderWidth: settings.ttsVoiceId === v.id ? 2 : 1, borderColor: settings.ttsVoiceId === v.id ? theme.primary : theme.border, borderRadius: 8 }}>
            <Text>{`${v.name}${v.language ? ` (${v.language})` : ""}`}</Text>
          </Pressable>
          <Button kind="secondary" testID={`set-preview-${v.id ?? "default"}`} label={ko.settings.preview}
            onPress={() => s.tts.speak(PREVIEW, { rate: settings.ttsRate, voiceId: v.id, onDone: () => {} })} />
        </View>
      ))}
    </Screen>
  );
  if (layout === "phone") return <Screen>{prefs}{voicePane}</Screen>;
  return <TwoPane layout={layout} left={prefs} right={voicePane} />;
}
