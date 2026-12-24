// S06 모범 대화 듣기 (REQ-005, 007)
import React, { useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { ko } from "../i18n/ko";
import { useServices } from "../services/context";
import { useSettingsStore } from "../state/settingsStore";
import { useLessonSession } from "../state/lessonSession";
import { playQueue } from "../services/speech";
import { routeForStep } from "../lib/lessonFlow";
import { Button, H1, H2, P, Screen, theme, Toggle, TwoPane, useLayout } from "../components/ui";
import { SpeedToggle } from "../components/SpeedToggle";
import { useLesson } from "../components/useLesson";

export function ListenScreen({ lessonId }: { lessonId: string }) {
  const s = useServices();
  const layout = useLayout();
  const lesson = useLesson(lessonId);
  const settings = useSettingsStore((x) => x.settings);
  const rate = useLessonSession((x) => x.rate);
  const setStep = useLessonSession((x) => x.setStep);
  const [current, setCurrent] = useState<number | null>(null);
  const [subtitles, setSubtitles] = useState(settings.subtitlesDefault);
  const [showKo, setShowKo] = useState(settings.koreanHelp);
  const q = useRef<{ stop(): void } | null>(null);
  useEffect(() => () => q.current?.stop(), []);
  if (!lesson) return <Screen><P>{ko.common.loading}</P></Screen>;

  const lines = lesson.modelDialogue;
  const play = (from = 0, only = false) => {
    q.current?.stop();
    const texts = only ? [lines[from].en] : lines.slice(from).map((l) => l.en);
    q.current = playQueue(s.tts, texts, { rate, voiceId: settings.ttsVoiceId, onLine: (i) => setCurrent(from + i), onDone: () => setCurrent(null) });
  };
  const stop = () => {
    q.current?.stop();
    setCurrent(null);
  };
  const next = () => {
    stop();
    setStep("shadow");
    s.nav.push(routeForStep(lessonId, "shadow"));
  };

  const dialogue = (
    <Screen>
      <H1>{lesson.title.ko}</H1>
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        {current === null ? <Button testID="listen-play" label={ko.listen.play} onPress={() => play(0)} /> : <Button testID="listen-stop" label={ko.listen.stop} onPress={stop} />}
      </View>
      <SpeedToggle />
      <Toggle testID="toggle-subtitles" label={ko.listen.subtitlesOff.replace(" 끄기", "")} value={subtitles} onChange={setSubtitles} />
      <Toggle testID="toggle-ko" label={ko.listen.koOn.replace(" 보기", "")} value={showKo} onChange={setShowKo} />
      {lines.map((l, i) => (
        <Pressable key={i} testID={`line-${i}`} accessibilityRole="button" accessibilityState={{ selected: current === i }} onPress={() => play(i, true)}
          style={{ padding: 12, borderRadius: 10, borderWidth: current === i ? 2 : 1, borderColor: current === i ? theme.primary : theme.border, backgroundColor: current === i ? "#EAF0FF" : theme.bg }}>
          <Text style={{ fontWeight: "700", color: theme.sub }}>{l.speaker}</Text>
          <Text testID={`line-en-${i}`} style={{ fontSize: 17 }}>{subtitles ? l.en : ko.listen.hidden}</Text>
          {showKo && layout === "phone" && <Text style={{ color: theme.sub }}>{l.ko}</Text>}
        </Pressable>
      ))}
      <Button testID="listen-next" label={ko.listen.next} onPress={next} />
    </Screen>
  );
  if (layout === "phone") return dialogue;
  const side = (
    <Screen>
      <H2>{ko.lessonStart.targets}</H2>
      {lesson.targetExpressions.map((t) => <P key={t.en}>• {t.en}</P>)}
      {showKo && lines.map((l, i) => <P key={i} style={{ color: current === i ? theme.primary : theme.sub }}>{`${i + 1}. ${l.ko}`}</P>)}
    </Screen>
  );
  return <TwoPane layout={layout} left={dialogue} right={side} />;
}
