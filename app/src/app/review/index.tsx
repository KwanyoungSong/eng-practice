import React from "react";
import { useLocalSearchParams } from "expo-router";
import { ReviewScreen } from "../../screens/ReviewScreen";

export default function ReviewRoute() {
  const { from, lesson } = useLocalSearchParams<{ from?: string; lesson?: string }>();
  return <ReviewScreen from={from} lessonId={lesson} />;
}
