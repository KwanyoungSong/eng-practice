// 루트 레이아웃: 서비스 조립·설정 로드·첫 실행 게이트(onboarded=false → /onboarding → /tutorial)·백그라운드 시간 제외
import React, { useEffect, useMemo, useState } from "react";
import { AppState, Text, View } from "react-native";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ServicesProvider, AppServices } from "../services/context";
import { createNav } from "../services/nav";
import { createServices } from "../services/createServices";
import { useSettingsStore } from "../state/settingsStore";
import { useLessonSession } from "../state/lessonSession";
import { needsOnboarding } from "../screens/OnboardingScreen";
import { ko } from "../i18n/ko";

export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();
  const nav = useMemo(() => createNav(router), [router]);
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
    const inSetup = ["onboarding", "diagnosis", "level", "tutorial"].includes(String(segments[0] ?? ""));
    if (inSetup) return;
    if (needsOnboarding(settings)) router.replace("/onboarding");
    else if (settings.tutorialPending) router.replace("/tutorial");
  }, [services, loaded, settings, segments, router]);

  if (failed) return <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}><Text>{ko.errors.INTERNAL}</Text></View>;
  if (!services) return <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}><Text>{ko.common.loading}</Text></View>;
  return (
    <ServicesProvider value={services}>
      <StatusBar style="dark" />
      {/* iOS 26 이상의 기본값은 투명 헤더라 본문이 헤더 뒤로 들어간다 → 불투명으로 고정 (ISS-049) */}
      <Stack screenOptions={{ headerBackTitle: ko.common.back, headerTransparent: false }}>
        <Stack.Screen name="index" options={{ title: ko.titles.home, headerBackVisible: false, gestureEnabled: false }} />
        <Stack.Screen name="onboarding" options={{ title: ko.titles.onboarding, headerBackVisible: false }} />
        <Stack.Screen name="diagnosis" options={{ title: ko.titles.diagnosis }} />
        <Stack.Screen name="level" options={{ title: ko.titles.level }} />
        <Stack.Screen name="tutorial" options={{ title: ko.titles.tutorial }} />
        <Stack.Screen name="review/index" options={{ title: ko.titles.review }} />
        <Stack.Screen name="review/cards" options={{ title: ko.titles.reviewCards }} />
        <Stack.Screen name="progress/index" options={{ title: ko.titles.progress }} />
        <Stack.Screen name="progress/conversation/[cid]" options={{ title: ko.titles.conversation }} />
        <Stack.Screen name="settings" options={{ title: ko.titles.settings }} />
        <Stack.Screen name="lesson/[id]" options={{ headerShown: false }} />
      </Stack>
    </ServicesProvider>
  );
}
