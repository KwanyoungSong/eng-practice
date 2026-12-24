// S12 학습 기록·진도 (REQ-015)
import React from "react";
import { Pressable, Text, View } from "react-native";
import { ko } from "../i18n/ko";
import { useServices } from "../services/context";
import { LEVELS, SITUATIONS } from "../content/schema";
import { useLoad } from "../components/useLoad";
import { H1, H2, P, Screen, theme, TwoPane, useLayout } from "../components/ui";

export function ProgressScreen() {
  const s = useServices();
  const layout = useLayout();
  const { data } = useLoad(async () => {
    const [lessons, progress, streak, total, recent] = await Promise.all([
      s.content.listLessons(), s.repos.progress.all(), s.repos.study.streak(s.today()), s.repos.study.totalSeconds(), s.repos.conversations.recent(10),
    ]);
    return { lessons, progress, streak, total, recent };
  }, [s]);
  if (!data) return <Screen><P>{ko.common.loading}</P></Screen>;
  const titleOf = (id: string) => data.lessons.find((l) => l.id === id)?.title ?? id;

  const matrix = (
    <View testID="pg-matrix" style={{ gap: 4 }}>
      <View style={{ flexDirection: "row" }}>
        <Text style={{ flex: 1 }} />
        {SITUATIONS.map((si) => <Text key={si} style={{ flex: 1, fontWeight: "700", textAlign: "center" }}>{ko.situations[si]}</Text>)}
      </View>
      {LEVELS.map((lv) => (
        <View key={lv} style={{ flexDirection: "row" }}>
          <Text style={{ flex: 1, fontWeight: "700" }}>{ko.levels[lv].name}</Text>
          {SITUATIONS.map((si) => {
            const cell = data.lessons.filter((l) => l.level === lv && l.situation === si);
            const done = cell.filter((l) => data.progress[l.id]?.status === "completed").length;
            return (
              <Text key={si} testID={`pg-cell-${lv}-${si}`} style={{ flex: 1, textAlign: "center", padding: 8, borderWidth: 1, borderColor: theme.border, color: done && done === cell.length ? theme.pass : theme.text }}>
                {ko.progress.cell(done, cell.length)}
              </Text>
            );
          })}
        </View>
      ))}
    </View>
  );
  const stats = (
    <View style={{ gap: 4 }}>
      <P testID="pg-streak">{ko.progress.streak(data.streak)}</P>
      <P testID="pg-total">{ko.progress.total(Math.round(data.total / 60))}</P>
    </View>
  );
  const recent = (
    <View style={{ gap: 6 }}>
      <H2>{ko.progress.recent}</H2>
      {data.recent.length === 0 ? <P testID="pg-none">{ko.progress.none}</P> : data.recent.map((c) => (
        <Pressable key={c.id} testID={`pg-conv-${c.id}`} accessibilityRole="button" onPress={() => s.nav.push(`/progress/conversation/${c.id}`)}
          style={{ padding: 10, borderWidth: 1, borderColor: theme.border, borderRadius: 8 }}>
          <Text>{titleOf(c.lessonId)}</Text>
          <Text style={{ color: theme.sub }}>{`${c.startedAt.slice(0, 10)} · ${c.turnCount}턴`}</Text>
        </Pressable>
      ))}
    </View>
  );
  if (layout === "phone") return <Screen><H1>{ko.progress.title}</H1>{matrix}{stats}{recent}</Screen>;
  return <TwoPane layout={layout} left={<Screen><H1>{ko.progress.title}</H1>{matrix}{stats}</Screen>} right={<Screen>{recent}</Screen>} />;
}
