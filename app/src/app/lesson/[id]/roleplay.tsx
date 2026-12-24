import React from "react";
import { useLocalSearchParams } from "expo-router";
import { RoleplayScreen } from "../../../screens/RoleplayScreen";

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RoleplayScreen lessonId={String(id)} />;
}
