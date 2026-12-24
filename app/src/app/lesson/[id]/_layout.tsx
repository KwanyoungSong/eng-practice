// 레슨 구간: 나가면(언마운트) 녹음 삭제 (NFR-05b)
import React, { useEffect } from "react";
import { Stack } from "expo-router";
import { useServices } from "../../../services/context";

export default function LessonLayout() {
  const s = useServices();
  useEffect(() => () => void s.recordings.clear(), [s]);
  return <Stack screenOptions={{ headerShown: false }} />;
}
