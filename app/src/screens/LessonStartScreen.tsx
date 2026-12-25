// S05 레슨 시작·오늘의 루틴 (REQ-004)
import React from "react";
import { View } from "react-native";
import { ko } from "../i18n/ko";
import { autosave } from "../services/autosave";
import { useServices } from "../services/context";
import { useSettingsStore } from "../state/settingsStore";
import { useLessonSession } from "../state/lessonSession";
import { firstStep, planRoutine } from "../lib/routine";
import { routeForStep } from "../lib/lessonFlow";
import { Button, H1, H2, P, Screen, theme, TwoPane, useLayout } from "../components/ui";
import { useLoad } from "../components/useLoad";

export function LessonStartScreen({ lessonId, focusKey = 0 }: { lessonId: string; focusKey?: number }) {
  const s = useServices();
  const layout = useLayout();
  const settings = useSettingsStore((x) => x.settings);
  const startSession = useLessonSession((x) => x.start);
  const setStep = useLessonSession((x) => x.setStep);
  const { data } = useLoad(async () => {
    const [lesson, due] = await Promise.all([s.content.getLesson(lessonId), s.repos.reviews.due(s.today())]);
    return { lesson, plan: planRoutine(s.routine, settings.level ?? lesson.level, due.length, lesson.routineOverride) };
  }, [s, lessonId, settings.level, focusKey]);
  if (!data) return <Screen><P>{ko.common.loading}</P></Screen>;
  const { lesson, plan } = data;

  const start = async () => {
    startSession(lesson.id, settings.ttsRate, s.now());
    await autosave("lesson in progress", () => s.repos.progress.markInProgress(lesson.id));
    const step = firstStep(plan);
    setStep(step);
    s.nav.push(routeForStep(lesson.id, step));
  };

  const steps = (
    <Screen>
      <H1>{lesson.title.ko}</H1>
      <H2>{ko.lessonStart.title}</H2>
      {plan.map((p, i) => (
        <View key={p.id} testID={`step-${p.id}`} style={{ borderWidth: 1, borderColor: theme.border, borderRadius: 10, padding: 12, opacity: p.skipped ? 0.5 : 1 }}>
          <P style={{ fontWeight: "700" }}>{`${i + 1}. ${p.nameKo} · ${ko.lessonStart.minutes(p.minutes)}`}</P>
          {p.skipped ? <P testID={`skipped-${p.id}`}>{ko.lessonStart.skipped}</P> : null}
          <P testID={`why-${p.id}`}>{p.whyKo}</P>
          <P style={{ color: theme.sub }}>{p.methodName}</P>
        </View>
      ))}
      <Button testID="lesson-start" label={ko.lessonStart.start} onPress={start} />
    </Screen>
  );
  const info = (
    <Screen>
      <P>{lesson.sceneKo}</P>
      <H2>{ko.lessonStart.targets}</H2>
      {lesson.targetExpressions.map((t) => <P key={t.en}>• {t.en}</P>)}
    </Screen>
  );
  return layout === "tablet" ? <TwoPane layout={layout} left={steps} right={info} /> : steps;
}
