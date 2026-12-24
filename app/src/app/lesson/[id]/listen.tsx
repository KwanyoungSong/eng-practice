import React from "react";
import { useLocalSearchParams } from "expo-router";
import { ListenScreen } from "../../../screens/ListenScreen";

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ListenScreen lessonId={String(id)} />;
}
