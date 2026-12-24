import React from "react";
import { useLocalSearchParams } from "expo-router";
import { LevelScreen } from "../screens/LevelScreen";
import { LEVELS, Level } from "../content/schema";

export default function LevelRoute() {
  const { recommended } = useLocalSearchParams<{ recommended?: string }>();
  return <LevelScreen recommended={LEVELS.includes(recommended as Level) ? (recommended as Level) : undefined} />;
}
