// S13 대화 기록 상세 (REQ-015): 자막 전체 + 피드백(읽기 전용, S09와 같은 부품)
import React from "react";
import { View } from "react-native";
import { ko } from "../i18n/ko";
import { useServices } from "../services/context";
import { useLoad } from "../components/useLoad";
import { CorrectionBody, CriteriaList, GoodPoint, NoCorrections } from "../components/FeedbackParts";
import { H1, H2, P, Screen, theme, TwoPane, useLayout } from "../components/ui";

export function ConversationDetailScreen({ conversationId }: { conversationId: string }) {
  const s = useServices();
  const layout = useLayout();
  const { data } = useLoad(async () => {
    const detail = await s.repos.conversations.get(conversationId);
    if (!detail) return null;
    const lesson = await s.content.getLesson(detail.conversation.lessonId).catch(() => null); // 없는 레슨이면 ID로 표시
    return { ...detail, lesson };
  }, [s, conversationId]);
  if (data === undefined) return <Screen><P>{ko.common.loading}</P></Screen>;
  if (data === null) return <Screen><P>{ko.progress.none}</P></Screen>;
  const { conversation, lesson, feedback: fb } = data;
  const transcript = (
    <View style={{ gap: 12 }}>
      <H1 testID="cd-title">{lesson?.title.ko ?? conversation.lessonId}</H1>
      {data.utterances.map((u) => (
        <P key={u.id} testID={`cd-utt-${u.seq}`}>{`${u.speaker === "ai" ? "AI" : ko.roleplay.you}: ${u.text}`}</P>
      ))}
    </View>
  );
  const feedback = (
    <View style={{ gap: 12 }}>
      <H2>{ko.feedback.criteria}</H2>
      {!fb ? <P testID="cd-no-feedback">{ko.feedback.failed}</P> : (
        <View testID="cd-feedback" style={{ gap: 6 }}>
          <P testID="cd-result">{ko.result[fb.result]}</P>
          <CriteriaList prefix="cd" criteria={fb.criteria} lesson={lesson} />
          <H2>{ko.feedback.goodPoint}</H2>
          <GoodPoint prefix="cd" goodPoint={fb.goodPoint} />
          <H2>{ko.feedback.corrections}</H2>
          {fb.corrections.length === 0 && <NoCorrections prefix="cd" alternative={fb.noCorrectionAlternative} />}
          {fb.corrections.map((c, i) => (
            <View key={i} testID={`cd-corr-${i}`} style={{ borderWidth: 1, borderColor: theme.border, borderRadius: 8, padding: 8, gap: 4 }}>
              <CorrectionBody prefix="cd" index={i} correction={c} level={conversation.level} showMeaning />
            </View>
          ))}
        </View>
      )}
    </View>
  );
  if (layout === "phone") return <Screen>{transcript}{feedback}</Screen>;
  return <TwoPane layout={layout} left={<Screen>{transcript}</Screen>} right={<Screen>{feedback}</Screen>} />;
}
