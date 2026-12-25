import React from "react";
import { Stack, useLocalSearchParams } from "expo-router";
import { TutorialScreen } from "../screens/TutorialScreen";

export default function TutorialRoute() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const fromSettings = from === "settings";
  return (
    <>
      {/* 첫 실행에서는 온보딩으로 되돌아갈 수 없다 */}
      <Stack.Screen options={{ headerBackVisible: fromSettings, gestureEnabled: fromSettings }} />
      <TutorialScreen fromSettings={fromSettings} />
    </>
  );
}
