// S16 마무리 (REQ-004 6단계, 013, 015): 카드 생성(중복 제외)·학습 시간 기록·요약
import React, { useEffect, useRef } from "react";
import { View } from "react-native";
import { ko } from "../i18n/ko";
import { autosave } from "../services/autosave";
import { useServices } from "../services/context";
import { useLessonSession } from "../state/lessonSession";
import { useConversationSession } from "../state/conversationSession";
import { cardCandidates } from "../lib/cards";
import { addDays } from "../lib/date";
import { Button, H1, P, Screen, theme, useLayout } from "../components/ui";
import { useLesson } from "../components/useLesson";

export function DoneScreen({ lessonId }: { lessonId: string }) {
  const s = useServices();
  const layout = useLayout();
  const lesson = useLesson(lessonId);
  const stored = useLessonSession((x) => x.wrapup);
  // "홈으로"에서 세션을 비운 뒤 화면이 사라질 때까지 요약을 그대로 보여 준다
  const shown = useRef(stored);
  if (stored) shown.current = stored;
  const summary = shown.current;

  useEffect(() => {
    if (!lesson || !useLessonSession.getState().beginWrapup()) return;
    (async () => {
      const sess = useLessonSession.getState();
      const today = s.today();
      let created = 0;
      for (const c of cardCandidates(lesson, sess.feedback?.corrections ?? [], sess.shadowResults))
        if (await autosave("review card", () => s.repos.reviews.create(c, today))) created++;
      const secs = sess.elapsedSeconds(s.now());
      await autosave("study time", () => s.repos.study.addSeconds(today, secs));
      try {
        s.recordings.clear(); // NFR-05b 레슨 종료 시 녹음 삭제
      } catch {
        // 못 지운 녹음은 다음 앱 시작 때 지운다 (createServices)
      }
      const { setWrapup, saveFailed } = useLessonSession.getState();
      setWrapup({ created, minutes: Math.round(secs / 60), completed: sess.feedback !== null, saveFailed });
    })();
  }, [lesson, s]);

  if (!lesson || !summary) return <Screen><P>{ko.common.loading}</P></Screen>;
  const home = () => {
    useLessonSession.getState().reset();
    useConversationSession.getState().reset();
    s.nav.replace("/");
  };
  return (
    <Screen maxWidth={layout === "tablet" ? 720 : undefined}>
      <H1>{ko.done.title}</H1>
      <View style={{ flexDirection: layout === "tablet" ? "row" : "column", gap: 12 }}>
        <View style={{ flex: 1, gap: 6 }}>
          <P>{lesson.title.ko}</P>
          <P testID="done-time">{ko.done.studied(summary.minutes)}</P>
        </View>
        <View style={{ flex: 1, gap: 6 }}>
          <P testID="done-cards">{ko.done.newCards(summary.created)}</P>
          {summary.created > 0 && <P testID="done-next">{ko.done.nextReview(addDays(s.today(), 1))}</P>}
        </View>
      </View>
      {!summary.completed && <P testID="done-incomplete" style={{ color: theme.sub }}>{ko.done.incomplete}</P>}
      {summary.saveFailed && <P testID="done-save-failed" style={{ color: theme.retry }}>{ko.done.saveFailed}</P>}
      <Button testID="done-home" label={ko.common.home} onPress={home} />
    </Screen>
  );
}
