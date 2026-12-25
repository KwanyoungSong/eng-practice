import React from "react";
import { HomeScreen } from "../screens/HomeScreen";
import { useFocusKey } from "../components/useFocusKey";

export default function HomeRoute() {
  return <HomeScreen focusKey={useFocusKey()} />;
}
