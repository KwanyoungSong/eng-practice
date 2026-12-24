// 루트 레이아웃: 서비스 조립·설정 로드·첫 실행 게이트(onboarded=false → /onboarding)·백그라운드 시간 제외
import React, { useEffect, useMemo, useState } from "react";
import { AppState, Text, View } from "react-native";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ServicesProvider, AppServices } from "../services/context";
import { createServices } from "../services/createServices";
import { useSettingsStore } from "../state/settingsStore";
import { useLessonSession } from "../state/lessonSession";
import { needsOnboarding } from "../screens/OnboardingScreen";
import { ko } from "../i18n/ko";

export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();
  const nav = useMemo(() => ({ push: (p: string) => router.push(p as never), replace: (p: string) => router.replace(p as never), back: () => router.back() }), [router]);
  const [services, setServices] = useState<AppServices | null>(null);
  const [failed, setFailed] = useState(false);
  const settings = useSettingsStore((x) => x.settings);
  const loaded = useSettingsStore((x) => x.loaded);

  useEffect(() => {
    createServices(nav)
      .then(async (s) => {
        await useSettingsStore.getState().load(s.repos.settings);
        setServices(s);
      })
      .catch(() => setFailed(true));
  }, [nav]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (st) => {
      if (st === "active") useLessonSession.getState().resume();
      else useLessonSession.getState().pause();
    });
    return () => sub.remove();
  }, []);

  // 첫 실행 게이트. 설정 삭제(wipe) 후 store.reset() → loaded=false → 다시 로드
  useEffect(() => {
    if (!services) return;
    if (!loaded) {
      void useSettingsStore.getState().load(services.repos.settings);
      return;
    }
    const inSetup = ["onboarding", "diagnosis", "level"].includes(String(segments[0] ?? ""));
    if (needsOnboarding(settings) && !inSetup) router.replace("/onboarding");
  }, [services, loaded, settings, segments, router]);

  if (failed) return <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}><Text>{ko.errors.INTERNAL}</Text></View>;
  if (!services) return <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}><Text>{ko.common.loading}</Text></View>;
  return (
    <ServicesProvider value={services}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerBackTitle: ko.common.back }}>
        <Stack.Screen name="index" options={{ title: "영어회화 튜터" }} />
        <Stack.Screen name="onboarding" options={{ title: ko.onboarding.title, headerBackVisible: false }} />
      </Stack>
    </ServicesProvider>
  );
}
