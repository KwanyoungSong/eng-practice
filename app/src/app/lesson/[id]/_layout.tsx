// 레슨 구간: 단계별 한국어 제목·뒤로 버튼 (iter-02 §4.4), 나가면(언마운트) 녹음 삭제 (NFR-05b)
import React, { useEffect } from "react";
import { Pressable, Text } from "react-native";
import { Stack, useRouter } from "expo-router";
import { useServices } from "../../../services/context";
import { clearQuietly } from "../../../services/recordings";
import { theme } from "../../../components/ui";
import { ko } from "../../../i18n/ko";

/** 중첩 Stack의 첫 화면(S05)에는 자동 뒤로 버튼이 없어 직접 둔다 */
function LessonBack() {
  const router = useRouter();
  return (
    <Pressable testID="lesson-back" accessibilityRole="button" accessibilityLabel={ko.common.back} onPress={() => (router.canGoBack() ? router.back() : router.dismissTo("/"))}
      style={{ minWidth: theme.touch, minHeight: theme.touch, justifyContent: "center" }}>
      <Text style={{ fontSize: 17, color: theme.primary }}>{`‹ ${ko.common.back}`}</Text>
    </Pressable>
  );
}

/** 뒤가 끝난 대화 화면이라 돌아갈 수 없는 단계 */
const NO_BACK = { headerLeft: () => null, headerBackVisible: false, gestureEnabled: false };

export default function LessonLayout() {
  const s = useServices();
  useEffect(() => () => clearQuietly(() => s.recordings.clear()), [s]);
  return (
    // headerTransparent: 루트 Stack과 같은 이유로 불투명 고정 (ISS-049)
    <Stack screenOptions={{ headerLeft: () => <LessonBack />, headerTransparent: false }}>
      <Stack.Screen name="index" options={{ title: ko.titles.lessonStart }} />
      <Stack.Screen name="listen" options={{ title: ko.titles.listen }} />
      <Stack.Screen name="shadow" options={{ title: ko.titles.shadow }} />
      <Stack.Screen name="roleplay" options={{ title: ko.titles.roleplay }} />
      <Stack.Screen name="feedback" options={{ title: ko.titles.feedback, ...NO_BACK }} />
      <Stack.Screen name="done" options={{ title: ko.titles.done, ...NO_BACK }} />
    </Stack>
  );
}
