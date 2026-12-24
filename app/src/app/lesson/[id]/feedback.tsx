import React from "react";
import { useLocalSearchParams } from "expo-router";
import { FeedbackScreen } from "../../../screens/FeedbackScreen";

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <FeedbackScreen lessonId={String(id)} />;
}
