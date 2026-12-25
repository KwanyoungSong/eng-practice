// S13 대화 기록 상세 (REQ-015): 자막 전체 + 피드백(읽기 전용)
import React from "react";
import { View } from "react-native";
import { ko } from "../i18n/ko";
import { useServices } from "../services/context";
import { useLoad } from "../components/useLoad";
import { KoreanNote } from "../components/KoreanNote";
import { H1, H2, P, Screen, theme, TwoPane, useLayout } from "../components/ui";

export function ConversationDetailScreen({ conversationId }: { conversationId: string }) {
  const s = useServices();
  const layout = useLayout();
  const { data } = useLoad(() => s.repos.conversations.get(conversationId), [s, conversationId]);
  if (data === undefined) return <Screen><P>{ko.common.loading}</P></Screen>;
  if (data === null) return <Screen><P>{ko.progress.none}</P></Screen>;
  const transcript = (
    <View style={{ gap: 12 }}>
      <H1>{data.conversation.lessonId}</H1>
      {data.utterances.map((u) => (
        <P key={u.id} testID={`cd-utt-${u.seq}`}>{`${u.speaker === "ai" ? "AI" : ko.roleplay.you}: ${u.text}`}</P>
      ))}
    </View>
  );
  const fb = data.feedback;
  const feedback = (
    <View style={{ gap: 12 }}>
      <H2>{ko.feedback.criteria}</H2>
      {!fb ? <P testID="cd-no-feedback">{ko.feedback.failed}</P> : (
        <View testID="cd-feedback" style={{ gap: 6 }}>
          <P testID="cd-result">{ko.result[fb.result]}</P>
          {fb.criteria.map((c) => <P key={c.id}>{`${c.met ? "✓" : "✗"} ${c.id}${c.quote ? ` “${c.quote}”` : ""}`}</P>)}
          <H2>{ko.feedback.goodPoint}</H2>
          <KoreanNote testID="cd-ko-good" text={fb.goodPoint.explanationKo} />
          <H2>{ko.feedback.corrections}</H2>
          {fb.corrections.length === 0 && <P>{ko.feedback.noCorrections}</P>}
          {fb.noCorrectionAlternative && (
            <>
              <P>{`${ko.feedback.alternative}: ${fb.noCorrectionAlternative.en}`}</P>
              <KoreanNote testID="cd-ko-alt" text={fb.noCorrectionAlternative.explanationKo} />
            </>
          )}
          {fb.corrections.map((c, i) => (
            <View key={i} style={{ borderWidth: 1, borderColor: theme.border, borderRadius: 8, padding: 8, gap: 4 }}>
              <P>{`${ko.feedback.original}: ${c.original}`}</P>
              <P>{`${ko.feedback.corrected}: ${c.corrected}`}</P>
              {c.meaningKo ? <P testID={`cd-meaning-${i}`}>{`${ko.feedback.meaning}: ${c.meaningKo}`}</P> : null}
              <KoreanNote testID={`cd-ko-${i}`} text={`${ko.feedback.explain}: ${c.explanationKo}`} />
            </View>
          ))}
        </View>
      )}
    </View>
  );
  if (layout === "phone") return <Screen>{transcript}{feedback}</Screen>;
  return <TwoPane layout={layout} left={<Screen>{transcript}</Screen>} right={<Screen>{feedback}</Screen>} />;
}
