import React from "react";
import { useLocalSearchParams } from "expo-router";
import { ConversationDetailScreen } from "../../../screens/ConversationDetailScreen";

export default function ConversationRoute() {
  const { cid } = useLocalSearchParams<{ cid: string }>();
  return <ConversationDetailScreen conversationId={String(cid)} />;
}
