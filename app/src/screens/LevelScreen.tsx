// S03 레벨 선택 (REQ-002)
import React from "react";
import { Pressable, Text, View } from "react-native";
import { LEVELS, Level } from "../content/schema";
import { ko } from "../i18n/ko";
import { useServices } from "../services/context";
import { useSettingsStore } from "../state/settingsStore";
import { H1, P, Screen, theme, useLayout } from "../components/ui";

export function LevelScreen({ recommended }: { recommended?: Level }) {
  const s = useServices();
  const layout = useLayout();
  const current = useSettingsStore((x) => x.settings.level);
  const setLevel = useSettingsStore((x) => x.setLevel);
  const update = useSettingsStore((x) => x.update);
  const choose = async (lv: Level) => {
    await setLevel(s.repos.settings, lv);
    await update(s.repos.settings, "onboarded", true);
    s.nav.replace("/");
  };
  return (
    <Screen>
      <H1>{ko.level.title}</H1>
      <View style={{ flexDirection: layout === "tablet" ? "row" : "column", gap: 12 }}>
        {LEVELS.map((lv) => (
          <Pressable
            key={lv}
            accessibilityRole="button"
            accessibilityLabel={`${ko.levels[lv].name} ${ko.level.choose}`}
            testID={`level-${lv}`}
            onPress={() => choose(lv)}
            style={{ flex: layout === "tablet" ? 1 : undefined, minHeight: 96, borderWidth: lv === current ? 2 : 1, borderColor: lv === current ? theme.primary : theme.border, borderRadius: 12, padding: 16, gap: 6 }}
          >
            <Text style={{ fontSize: 20, fontWeight: "700" }}>
              {ko.levels[lv].name} <Text style={{ color: theme.sub }}>{ko.levels[lv].cefr}</Text>
            </Text>
            {recommended === lv && <Text testID="level-recommended" style={{ color: theme.primary, fontWeight: "700" }}>{ko.level.recommended}</Text>}
            <P>{ko.levels[lv].desc}</P>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}
