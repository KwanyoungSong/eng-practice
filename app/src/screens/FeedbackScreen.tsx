// S09 대화 후 피드백 (REQ-012, 013): 결과·조건·잘한 점·교정 ≤3·다시 말해 보기·한국어 표시 규칙·저장
import React, { useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { ko } from "../i18n/ko";
import { useServices } from "../services/context";
import { useSettingsStore } from "../state/settingsStore";
import { useLessonSession } from "../state/lessonSession";
import { useConversationSession } from "../state/conversationSession";
import { FeedbackResponse, TutorApiError } from "../services/tutorApi";
import { compareSentence, THRESHOLDS } from "../lib/compare/align";
import { routeForStep } from "../lib/lessonFlow";
import type { Lesson } from "../content/schema";
import { Button, H1, H2, P, Screen, theme, TwoPane, useLayout } from "../components/ui";
import { useLesson } from "../components/useLesson";

const RESULT_COLOR = { success: theme.pass, almost: theme.almost, retry: theme.retry };

export function FeedbackScreen({ lessonId }: { lessonId: string }) {
  const s = useServices();
  const layout = useLayout();
  const lesson = useLesson(lessonId);
  const settings = useSettingsStore((x) => x.settings);
  const level = settings.level ?? lesson?.level ?? "INT";
  const { conversationId, feedback, setFeedback, setStep } = useLessonSession();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(0);
  const [koOpen, setKoOpen] = useState<Set<number>>(new Set());
  const [retry, setRetry] = useState<Record<number, { phase: "listening" | "done"; score?: number }>>({});
  const correctionIds = useRef<string[]>([]);

  const load = async (l: Lesson) => {
    setError(null);
    setLoading(true);
    try {
      const conv = useConversationSession.getState();
      const history = conv.lines.map((x) => ({ speaker: x.speaker, text: x.text }));
      const r: FeedbackResponse = await s.api.feedback({ lesson: l, level, history, hintsUsed: conv.hintsUsed });
      const data = { ...r, goodPoint: { quote: r.goodPoint.quote ?? "", explanationKo: r.goodPoint.explanationKo } };
      setFeedback(data);
      if (conversationId) {
        await s.repos.conversations.saveFeedback(conversationId, data);
        correctionIds.current = ((await s.repos.conversations.get(conversationId))?.corrections ?? []).map((c) => c.id);
      }
      await s.repos.progress.markCompleted(l.id); // [가정] 레슨 완료 = 피드백 표시
    } catch (e) {
      setError(ko.errors[e instanceof TutorApiError ? e.code : "INTERNAL"] ?? ko.feedback.failed);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    if (lesson && !feedback) void load(lesson);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson]);

  if (!lesson || (loading && !feedback)) return <Screen><P testID="fb-loading">{ko.feedback.loading}</P></Screen>;
  if (error && !feedback)
    return (
      <Screen>
        <P testID="fb-error" style={{ color: theme.retry }}>{error}</P>
        <Button testID="fb-reload" label={ko.common.retry} onPress={() => load(lesson)} />
        <Button kind="secondary" label={ko.feedback.next} onPress={() => s.nav.push(routeForStep(lessonId, "wrapup"))} />
      </Screen>
    );
  if (!feedback) return null;

  const showKo = (i: number) => settings.koreanHelp || koOpen.has(i);
  const sayAgain = (i: number) => {
    setRetry((r) => ({ ...r, [i]: { phase: "listening" } }));
    s.stt.listen({
      onFinal: async (text) => {
        const c = feedback.corrections[i];
        const score = compareSentence(c.corrected, text).score;
        setRetry((r) => ({ ...r, [i]: { phase: "done", score } }));
        const id = correctionIds.current[i];
        if (id) await s.repos.conversations.setCorrectionRetryScore(id, score);
      },
      onError: () => setRetry((r) => ({ ...r, [i]: { phase: "done", score: 0 } })),
    });
  };

  const criteria = (
    <View style={{ gap: 6 }}>
      <H2>{ko.feedback.criteria}</H2>
      {lesson.scenario.successCriteria.map((sc) => {
        const c = feedback.criteria.find((x) => x.id === sc.id);
        return (
          <View key={sc.id} testID={`fb-crit-${sc.id}`}>
            <P>{`${c?.met ? "✓ " + ko.feedback.met : "✗ " + ko.feedback.notMet} · ${sc.id} ${sc.descriptionKo}`}</P>
            {c?.quote ? <P style={{ color: theme.sub }}>“{c.quote}”</P> : null}
          </View>
        );
      })}
    </View>
  );

  const correctionCard = (i: number) => {
    const c = feedback.corrections[i];
    const meaning = (c as { meaningKo?: string }).meaningKo;
    const rt = retry[i];
    return (
      <View key={i} testID={`fb-corr-${i}`} style={{ borderWidth: 1, borderColor: theme.border, borderRadius: 10, padding: 12, gap: 4 }}>
        <P>{`${ko.feedback.original}: “${c.original}”`}</P>
        <P style={{ fontWeight: "700" }}>{`${ko.feedback.corrected}: ${c.corrected}`}</P>
        {level !== "BEG" && <P>{`${ko.feedback.natural}: ${c.natural}`}</P>}
        {showKo(i) ? (
          <P testID={`fb-explain-${i}`}>{`${ko.feedback.explain}: ${c.explanationKo}`}</P>
        ) : (
          <Button kind="secondary" testID={`fb-ko-${i}`} label={ko.feedback.explainKo} onPress={() => setKoOpen(new Set(koOpen).add(i))} />
        )}
        {rt?.phase === "listening" ? (
          <P>{ko.feedback.sayAgainPrompt}{meaning ? ` — ${meaning}` : ""}</P>
        ) : (
          <Button testID={`fb-say-${i}`} label={ko.feedback.sayAgain} onPress={() => sayAgain(i)} />
        )}
        {rt?.phase === "done" && rt.score !== undefined && (
          <P testID={`fb-say-result-${i}`} style={{ color: rt.score >= THRESHOLDS.pass ? theme.pass : theme.retry }}>
            {`${rt.score >= THRESHOLDS.pass ? ko.feedback.success : ko.feedback.tryAgain} · ${ko.shadow.score(rt.score)}`}
          </P>
        )}
      </View>
    );
  };

  const summary = (
    <Screen>
      <H1>{ko.feedback.criteria}</H1>
      <Text testID="fb-result" style={{ fontSize: 22, fontWeight: "800", color: RESULT_COLOR[feedback.result] }}>{ko.result[feedback.result]}</Text>
      {criteria}
      <H2>{ko.feedback.goodPoint}</H2>
      {feedback.goodPoint.quote ? <P>“{feedback.goodPoint.quote}”</P> : null}
      {(settings.koreanHelp || level !== "ADV") && <P>{feedback.goodPoint.explanationKo}</P>}
      <H2>{ko.feedback.corrections}</H2>
      {feedback.corrections.length === 0 ? (
        <View testID="fb-no-corrections">
          <P>{ko.feedback.noCorrections}</P>
          {feedback.noCorrectionAlternative && <P>{`${ko.feedback.alternative}: ${feedback.noCorrectionAlternative.en}`}</P>}
        </View>
      ) : layout === "tablet" ? (
        feedback.corrections.map((c, i) => (
          <Pressable key={i} testID={`fb-corr-item-${i}`} onPress={() => setSelected(i)} style={{ padding: 10, borderWidth: i === selected ? 2 : 1, borderColor: i === selected ? theme.primary : theme.border, borderRadius: 8 }}>
            <Text>{`${i + 1}. ${c.original}`}</Text>
          </Pressable>
        ))
      ) : (
        feedback.corrections.map((_, i) => correctionCard(i))
      )}
      <Button testID="fb-next" label={ko.feedback.next} onPress={() => { setStep("wrapup"); s.nav.push(routeForStep(lessonId, "wrapup")); }} />
    </Screen>
  );
  if (layout === "phone" || feedback.corrections.length === 0) return summary;
  return <TwoPane layout={layout} left={summary} right={<Screen>{correctionCard(selected)}</Screen>} />;
}
