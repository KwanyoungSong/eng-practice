// S04 홈: 상황 세그먼트·레슨 카드(완료)·레벨·연속일·오늘 복습 N·오프라인 배지, 태블릿 2칸 (REQ-003, 014, 019, NFR-02)
import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { SITUATIONS, Situation, LessonSummary } from "../content/schema";
import { lessonsFor } from "../content/source";
import { ko } from "../i18n/ko";
import { useServices } from "../services/context";
import { useSettingsStore } from "../state/settingsStore";
import { Button, H1, H2, P, Screen, Segmented, theme, TwoPane, useLayout } from "../components/ui";
import { useLoad } from "../components/useLoad";
import { useOnline } from "../components/useOnline";

export function HomeScreen({ focusKey = 0 }: { focusKey?: number }) {
  const s = useServices();
  const layout = useLayout();
  const level = useSettingsStore((x) => x.settings.level) ?? "INT";
  const situation = useSettingsStore((x) => x.situation);
  const setSituation = useSettingsStore((x) => x.setSituation);
  const [selected, setSelected] = useState<string | null>(null);
  const online = useOnline();
  const { data } = useLoad(async () => {
    const [all, progress, due, streak] = await Promise.all([
      s.content.listLessons(), s.repos.progress.all(), s.repos.reviews.due(s.today()), s.repos.study.streak(s.today()),
    ]);
    return { all, progress, dueCount: due.length, streak };
  }, [s, focusKey]);

  if (!data) return <Screen><P>{ko.common.loading}</P></Screen>;
  const lessons = lessonsFor(data.all, level, situation);
  const open = (l: LessonSummary) => (layout === "tablet" ? setSelected(l.id) : s.nav.push(`/lesson/${l.id}`));
  const detail = data.all.find((l) => l.id === selected) ?? (layout === "tablet" ? lessons[0] : undefined);

  const left = (
    <Screen>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <H1>{ko.appName}</H1>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Button kind="secondary" label={ko.home.progress} onPress={() => s.nav.push("/progress")} />
          <Button kind="secondary" label={ko.home.settings} onPress={() => s.nav.push("/settings")} />
        </View>
      </View>
      <P testID="home-level">{`${ko.levels[level].name} (${ko.levels[level].cefr}) · ${ko.home.streak(data.streak)}`}</P>
      {!online && <P testID="home-offline" style={{ color: theme.almost }}>{ko.home.offline}</P>}
      {data.dueCount > 0 && <Button testID="home-review" label={ko.home.reviewToday(data.dueCount)} onPress={() => s.nav.push("/review")} />}
      <Segmented<Situation> testIDPrefix="sit" value={situation} onChange={(v) => { setSituation(v); setSelected(null); }} options={SITUATIONS.map((v) => ({ value: v, label: ko.situations[v] }))} />
      {lessons.length === 0 && <P>{ko.home.emptyCell}</P>}
      {lessons.map((l) => {
        const done = data.progress[l.id]?.status === "completed";
        return (
          <Pressable key={l.id} testID={`lesson-card-${l.id}`} accessibilityRole="button" accessibilityLabel={`${l.title} ${done ? ko.home.completed : ko.home.notCompleted}`} onPress={() => open(l)}
            style={{ borderWidth: 1, borderColor: selected === l.id ? theme.primary : theme.border, borderRadius: 12, padding: 14, gap: 4, minHeight: 72 }}>
            <Text style={{ fontSize: 17, fontWeight: "700" }}>{l.title}</Text>
            <Text numberOfLines={2} style={{ color: theme.sub }}>{l.sceneKo}</Text>
            <Text testID={`lesson-status-${l.id}`} style={{ color: done ? theme.pass : theme.sub }}>{done ? `✓ ${ko.home.completed}` : ko.home.notCompleted}</Text>
          </Pressable>
        );
      })}
    </Screen>
  );
  if (layout === "phone") return left;
  const right = detail ? (
    <Screen>
      <H2>{detail.title}</H2>
      <P>{detail.sceneKo}</P>
      <Button testID="home-detail-start" label={ko.common.start} onPress={() => s.nav.push(`/lesson/${detail.id}`)} />
    </Screen>
  ) : (
    <Screen><P>{ko.home.selectLesson}</P></Screen>
  );
  return <TwoPane layout={layout} left={left} right={right} />;
}
