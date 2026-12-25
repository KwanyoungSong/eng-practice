import React from "react";
import { useLocalSearchParams } from "expo-router";
import { LessonStartScreen } from "../../../screens/LessonStartScreen";
import { useFocusKey } from "../../../components/useFocusKey";

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <LessonStartScreen lessonId={String(id)} focusKey={useFocusKey()} />;
}
