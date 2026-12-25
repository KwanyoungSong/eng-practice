// S09 대화 후 피드백 (REQ-012, 013): 결과·조건·잘한 점·교정 ≤3·다시 말해 보기·한국어 표시 규칙·저장
import React, { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import { ko } from "../i18n/ko";
import { autosave } from "../services/autosave";
import { useServices } from "../services/context";
import { useSettingsStore } from "../state/settingsStore";
import { useLessonSession } from "../state/lessonSession";
import { useConversationSession } from "../state/conversationSession";
import { FeedbackResponse, TutorApiError } from "../services/tutorApi";
import { compareSentence, THRESHOLDS } from "../lib/compare/align";
import { compareHintsFor } from "../lib/compare/hints";
import { ListenHandle, VOICE_END_SILENCE_MS } from "../services/speech";
import { routeForStep } from "../lib/lessonFlow";
import type { Lesson } from "../content/schema";
import { Button, H1, H2, ListItem, P, Screen, theme, TwoPane, useLayout } from "../components/ui";
import { CorrectionBody, CriteriaList, GoodPoint, NoCorrections } from "../components/FeedbackParts";
import { checkMic, MicIssue, MicPermissionModal } from "../components/MicPermissionModal";
import { useLesson } from "../components/useLesson";

const HANGUL_RE = /[가-힣]/;
const RESULT_COLOR = { success: theme.pass, almost: theme.almost, retry: theme.retry };

export function FeedbackScreen({ lessonId }: { lessonId: string }) {
  const s = useServices();
  const layout = useLayout();
  const lesson = useLesson(lessonId);
  const settings = useSettingsStore((x) => x.settings);
  const level = settings.level ?? lesson?.level ?? "INT";
  const { conversationId, feedback, setFeedback, setStep } = useLessonSession();
  const [error, setError] = useState<{ message: string; retryable: boolean } | null>(null);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(0);
  const [koOpen, setKoOpen] = useState<Set<number>>(new Set());
  /** 다시 말해 보기: empty = 빈 인식·일시 오류 (점수 없음) */
  const [retry, setRetry] = useState<Record<number, { phase: "empty" } | { phase: "done"; score: number }>>({});
  /** 말하는 중인 교정 (버튼을 누른 때부터 듣기가 끝날 때까지) */
  const [sayingIdx, setSayingIdx] = useState<number | null>(null);
  const [micIssue, setMicIssue] = useState<MicIssue | null>(null);
  const handle = useRef<ListenHandle | null>(null);
  const alive = useRef(true);
  /** 마이크 확인 중 이동하면 듣기를 시작하지 않도록 순번을 둔다 */
  const saySeq = useRef(0);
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
      // 저장은 각각 따로: 하나가 실패해도 나머지를 저장하고 피드백은 그대로 보인다 (iter-03 ADR-021)
      if (conversationId)
        correctionIds.current =
          (await autosave("feedback", async () => {
            await s.repos.conversations.saveFeedback(conversationId, data);
            return ((await s.repos.conversations.get(conversationId))?.corrections ?? []).map((c) => c.id);
          })) ?? [];
      // 레슨 완료 = 사용자 발화가 1개 이상인 대화의 피드백을 받음 (iter-03 ADR-019)
      if (history.some((h) => h.speaker === "user")) await autosave("lesson completed", () => s.repos.progress.markCompleted(l.id));
    } catch (e) {
      const known = e instanceof TutorApiError;
      // 서버가 준 retryable 을 그대로 쓴다 (iter-02 §6)
      setError({ message: ko.errors[known ? e.code : "INTERNAL"] ?? ko.feedback.failed, retryable: known ? e.retryable : true });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    if (lesson && !feedback) void load(lesson);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson]);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      handle.current?.cancel();
    };
  }, []);

  const next = () => {
    saySeq.current++;
    handle.current?.cancel();
    setSayingIdx(null);
    setStep("wrapup");
    s.nav.push(routeForStep(lessonId, "wrapup"));
  };

  if (!lesson || (loading && !feedback)) return <Screen><P testID="fb-loading">{ko.feedback.loading}</P></Screen>;
  if (error && !feedback)
    return (
      <Screen>
        <P testID="fb-error" style={{ color: theme.retry }}>{error.message}</P>
        {error.retryable && <Button testID="fb-reload" label={ko.common.retry} onPress={() => load(lesson)} />}
        <Button kind="secondary" testID="fb-error-next" label={ko.feedback.next} onPress={next} />
      </Screen>
    );
  if (!feedback) return null;

  const sayAgain = async (i: number) => {
    if (sayingIdx !== null) return;
    const my = ++saySeq.current;
    setSayingIdx(i);
    const issue = await checkMic(s.stt, s.isOnline); // 탭할 때마다 확인 (그 사이 권한이 바뀔 수 있음)
    if (!alive.current || my !== saySeq.current) return;
    if (issue) {
      setSayingIdx(null);
      return setMicIssue(issue);
    }
    const finish = (r?: { phase: "empty" } | { phase: "done"; score: number }) => {
      setSayingIdx(null);
      setRetry(({ [i]: _old, ...rest }) => (r ? { ...rest, [i]: r } : rest));
    };
    setRetry(({ [i]: _old, ...rest }) => rest);
    handle.current = s.stt.listen(
      {
        onFinal: async (text) => {
          if (!text) return finish({ phase: "empty" });
          const { corrected } = feedback.corrections[i];
          const hints = compareHintsFor(lesson, corrected);
          const score = compareSentence(corrected, text, hints.aliases, hints.wildcards).score;
          finish({ phase: "done", score });
          const id = correctionIds.current[i];
          if (id) await autosave("retry score", () => s.repos.conversations.setCorrectionRetryScore(id, score));
        },
        onError: (code) => {
          if (code === "PERMISSION_DENIED" || code === "NOT_SUPPORTED") setMicIssue(code);
          else if (code === "NETWORK") setMicIssue("OFFLINE_REMOTE");
          else return finish({ phase: "empty" });
          finish();
        },
      },
      { endSilenceMs: VOICE_END_SILENCE_MS },
    );
  };

  const correctionCard = (i: number) => {
    const c = feedback.corrections[i];
    const rt = retry[i];
    const box = (children: React.ReactNode) => (
      <View key={i} testID={`fb-corr-${i}`} style={{ borderWidth: 1, borderColor: theme.border, borderRadius: 10, padding: 12, gap: 4 }}>{children}</View>
    );
    // 말하는 동안 문장과 설명을 가리고 뜻만 보인다 (iter-03 ADR-018). 설명에도 정답 단어가 들어간다
    if (sayingIdx === i)
      return box(
        <P testID={`fb-recall-${i}`}>
          {HANGUL_RE.test(c.meaningKo ?? "") ? `${ko.feedback.sayAgainPrompt} — ${c.meaningKo}` : ko.feedback.sayAgainNoMeaning(c.original)}
        </P>,
      );
    return box(
      <>
        <CorrectionBody prefix="fb" index={i} correction={c} level={level} open={koOpen.has(i)} onOpen={() => setKoOpen(new Set(koOpen).add(i))} />
        <Button testID={`fb-say-${i}`} label={ko.feedback.sayAgain} disabled={sayingIdx !== null} onPress={() => void sayAgain(i)} />
        {rt?.phase === "empty" && <P testID={`fb-say-empty-${i}`} style={{ color: theme.retry }}>{ko.feedback.sayAgainEmpty}</P>}
        {rt?.phase === "done" && (
          <P testID={`fb-say-result-${i}`} style={{ color: rt.score >= THRESHOLDS.pass ? theme.pass : theme.retry }}>
            {`${rt.score >= THRESHOLDS.pass ? ko.feedback.success : ko.feedback.tryAgain} · ${ko.shadow.score(rt.score)}`}
          </P>
        )}
      </>,
    );
  };

  const summary = (
    <Screen>
      <H1>{ko.feedback.criteria}</H1>
      <Text testID="fb-result" style={{ fontSize: 22, fontWeight: "800", color: RESULT_COLOR[feedback.result] }}>{ko.result[feedback.result]}</Text>
      <H2>{ko.feedback.criteria}</H2>
      <CriteriaList prefix="fb" criteria={feedback.criteria} lesson={lesson} />
      <H2>{ko.feedback.goodPoint}</H2>
      <GoodPoint prefix="fb" goodPoint={feedback.goodPoint} />
      <H2>{ko.feedback.corrections}</H2>
      {feedback.corrections.length === 0 ? (
        <NoCorrections prefix="fb" alternative={feedback.noCorrectionAlternative} />
      ) : layout === "tablet" ? (
        feedback.corrections.map((c, i) => (
          <ListItem key={i} testID={`fb-corr-item-${i}`} selected={i === selected} disabled={sayingIdx !== null} onPress={() => setSelected(i)}>
            <Text>{`${i + 1}. ${sayingIdx === i ? ko.feedback.sayingNow : c.original}`}</Text>
          </ListItem>
        ))
      ) : (
        feedback.corrections.map((_, i) => correctionCard(i))
      )}
      <Button testID="fb-next" label={ko.feedback.next} onPress={next} />
      <MicPermissionModal issue={micIssue} onClose={() => setMicIssue(null)} onOpenSettings={s.openSettings} />
    </Screen>
  );
  if (layout === "phone" || feedback.corrections.length === 0) return summary;
  return <TwoPane layout={layout} left={summary} right={<Screen>{correctionCard(selected)}</Screen>} />;
}
