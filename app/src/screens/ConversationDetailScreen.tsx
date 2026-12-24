// S13 대화 기록 상세 (REQ-015): 자막 전체 + 피드백(읽기 전용)
import React from "react";
import { View } from "react-native";
import { ko } from "../i18n/ko";
import { useServices } from "../services/context";
import { useLoad } from "../components/useLoad";
import { H1, H2, P, Screen, theme, TwoPane, useLayout } from "../components/ui";

export function ConversationDetailScreen({ conversationId }: { conversationId: string }) {
  const s = useServices();
  const layout = useLayout();
  const { data } = useLoad(() => s.repos.conversations.get(conversationId), [s, conversationId]);
  if (data === undefined) return <Screen><P>{ko.common.loading}</P></Screen>;
  if (data === null) return <Screen><P>{ko.progress.none}</P></Screen>;
  const transcript = (
    <Screen>
      <H1>{data.conversation.lessonId}</H1>
      {data.utterances.map((u) => (
        <P key={u.id} testID={`cd-utt-${u.seq}`}>{`${u.speaker === "ai" ? "AI" : ko.roleplay.you}: ${u.text}`}</P>
      ))}
    </Screen>
  );
  const fb = data.feedback;
  const feedback = (
    <Screen>
      <H2>{ko.feedback.criteria}</H2>
      {!fb ? <P testID="cd-no-feedback">{ko.feedback.failed}</P> : (
        <View testID="cd-feedback" style={{ gap: 6 }}>
          <P testID="cd-result">{ko.result[fb.result]}</P>
          {fb.criteria.map((c) => <P key={c.id}>{`${c.met ? "✓" : "✗"} ${c.id}${c.quote ? ` “${c.quote}”` : ""}`}</P>)}
          <H2>{ko.feedback.goodPoint}</H2>
          <P>{fb.goodPoint.explanationKo}</P>
          <H2>{ko.feedback.corrections}</H2>
          {fb.corrections.length === 0 && <P>{ko.feedback.noCorrections}</P>}
          {fb.corrections.map((c, i) => (
            <View key={i} style={{ borderWidth: 1, borderColor: theme.border, borderRadius: 8, padding: 8 }}>
              <P>{`${ko.feedback.original}: ${c.original}`}</P>
              <P>{`${ko.feedback.corrected}: ${c.corrected}`}</P>
              <P>{`${ko.feedback.explain}: ${c.explanationKo}`}</P>
            </View>
          ))}
        </View>
      )}
    </Screen>
  );
  if (layout === "phone") return <Screen>{transcript}{feedback}</Screen>;
  return <TwoPane layout={layout} left={transcript} right={feedback} />;
}
