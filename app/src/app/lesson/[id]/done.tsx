import React from "react";
import { useLocalSearchParams } from "expo-router";
import { DoneScreen } from "../../../screens/DoneScreen";

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <DoneScreen lessonId={String(id)} />;
}
