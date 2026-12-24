import React from "react";
import { useLocalSearchParams } from "expo-router";
import { ShadowScreen } from "../../../screens/ShadowScreen";

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ShadowScreen lessonId={String(id)} />;
}
