import React from "react";
import { ProgressScreen } from "../../screens/ProgressScreen";
import { useFocusKey } from "../../components/useFocusKey";

export default function ProgressRoute() {
  return <ProgressScreen focusKey={useFocusKey()} />;
}
