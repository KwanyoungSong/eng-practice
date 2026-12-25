// S14 설정 (REQ-016, 017, 002)
import React, { useEffect, useState } from "react";
import { AppState, Text, View } from "react-native";
import { ko } from "../i18n/ko";
import { useServices } from "../services/context";
import { useSettingsStore } from "../state/settingsStore";
import { useLessonSession } from "../state/lessonSession";
import { useConversationSession } from "../state/conversationSession";
import { LEVELS } from "../content/schema";
import { resolveVoice, selectableVoices, Voice, voiceName } from "../lib/voices";
import { wipeAll } from "../data/db";
import { TURN_GAPS } from "../data/repos/settings";
import { makeRepos } from "../data/repos";
import { useLoad } from "../components/useLoad";
import { Button, H1, H2, ListItem, P, Screen, Segmented, theme, Toggle, TwoPane, useLayout } from "../components/ui";
import { PrivacyNotice } from "./OnboardingScreen";

const PREVIEW = "Hi, I'm in room 512, and there's a problem with my room.";

export function SettingsScreen() {
  const s = useServices();
  const layout = useLayout();
  const { settings, update, setLevel } = useSettingsStore();
  const { data: allVoices, reload } = useLoad(() => s.tts.listVoices(), [s]);
  // 설정 앱에서 음성을 받고 돌아오면 목록을 새로 읽는다
  useEffect(() => {
    const sub = AppState.addEventListener("change", (st) => {
      if (st === "active") void reload().catch(() => {}); // 못 읽으면 지금 목록을 유지한다
    });
    return () => sub.remove();
  }, [reload]);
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

  // 내용 조각(View)만 만든다. ScrollView 는 폰 1개, 태블릿 칸마다 1개 (iter-02 §4.5)
  const prefs = (
    <View style={{ gap: 12 }}>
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
      <H2>{ko.settings.turnGap}</H2>
      <Segmented testIDPrefix="set-gap" value={String(settings.turnGapMs)} onChange={(v) => update(repo, "turnGapMs", TURN_GAPS.find((g) => String(g) === v) ?? settings.turnGapMs)}
        options={TURN_GAPS.map((g) => ({ value: String(g), label: ko.settings.turnGapLabel(g) }))} />
      <P style={{ color: theme.sub }}>{ko.settings.turnGapHelp}</P>
      <Button kind="secondary" testID="set-tutorial" label={ko.settings.tutorial} onPress={() => s.nav.push("/tutorial?from=settings")} />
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
    </View>
  );
  const voices = selectableVoices(allVoices ?? []);
  const describe = (v?: Voice) => (v ? `${voiceName(v.name)} · ${ko.settings.quality[v.quality]}` : ko.settings.voiceSystem);
  const auto = resolveVoice(voices, null);
  /** 고른 음성이 지워졌으면 "자동"으로 재생되므로 그렇게 보인다 */
  const chosen = voices.some((v) => v.id === settings.ttsVoiceId) ? settings.ttsVoiceId : null;
  const rows = [{ id: null as string | null, title: ko.settings.voiceAuto, detail: allVoices ? describe(voices.find((v) => v.id === auto)) : null }, ...voices.map((v) => ({ id: v.id, title: describe(v), detail: null }))];
  const voicePane = (
    <View style={{ gap: 12 }}>
      <H2>{ko.settings.voice}</H2>
      {allVoices && !auto && <P testID="set-voice-guide">{ko.settings.voiceGuide}</P>}
      {rows.map((v) => (
        <View key={v.id ?? "default"} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <ListItem testID={`set-voice-${v.id ?? "default"}`} accessibilityRole="radio" selected={chosen === v.id}
            onPress={() => update(repo, "ttsVoiceId", v.id)} style={{ flex: 1 }}>
            <Text>{v.title}</Text>
            {v.detail && <Text testID="set-voice-auto-now" style={{ color: theme.sub }}>{v.detail}</Text>}
          </ListItem>
          <Button kind="secondary" testID={`set-preview-${v.id ?? "default"}`} label={ko.settings.preview}
            onPress={() => s.tts.speak(PREVIEW, { rate: settings.ttsRate, voiceId: v.id, onDone: () => {} })} />
        </View>
      ))}
    </View>
  );
  if (layout === "phone") return <Screen>{prefs}{voicePane}</Screen>;
  return <TwoPane layout={layout} left={<Screen>{prefs}</Screen>} right={<Screen>{voicePane}</Screen>} />;
}
