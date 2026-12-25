// S07 따라 하기 (REQ-006, 007, 018)
import React, { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import { ko } from "../i18n/ko";
import { autosave } from "../services/autosave";
import { useServices } from "../services/context";
import { useSettingsStore } from "../state/settingsStore";
import { useLessonSession } from "../state/lessonSession";
import { compareSentence, CompareResult, splitSentence } from "../lib/compare/align";
import { compareHintsFor } from "../lib/compare/hints";
import type { ListenHandle } from "../services/speech";
import { routeForStep } from "../lib/lessonFlow";
import { Button, H1, ListItem, P, Screen, theme, TwoPane, useLayout, VerdictBadge, VERDICT_COLOR } from "../components/ui";
import { SpeedToggle } from "../components/SpeedToggle";
import { WordDiff } from "../components/WordDiff";
import { MicPermissionModal } from "../components/MicPermissionModal";
import { useLesson } from "../components/useLesson";
import { useMicCheck } from "../components/useMicCheck";
import { MicButton } from "../components/MicButton";

export function ShadowScreen({ lessonId }: { lessonId: string }) {
  const s = useServices();
  const layout = useLayout();
  const lesson = useLesson(lessonId);
  const settings = useSettingsStore((x) => x.settings);
  const sess = useLessonSession();
  const mic = useMicCheck();
  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState<"ready" | "recording" | "stopping" | "result" | "empty">("ready");
  const [result, setResult] = useState<CompareResult | null>(null);
  const [lastUri, setLastUri] = useState<string | null>(null);
  const [secs, setSecs] = useState(0);
  const handle = useRef<ListenHandle | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  /** 원어민 음성과 내 목소리 재생을 모두 멈춘다 (iter-03 §8.2) */
  const stopPlayback = () => {
    s.tts.stop();
    s.recordings.stop();
  };
  useEffect(() => () => { handle.current?.cancel(); clearInterval(timer.current); stopPlayback(); }, [s]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!lesson) return <Screen><P>{ko.common.loading}</P></Screen>;

  const item = lesson.shadowing[idx];
  const hints = compareHintsFor(lesson, item.en);
  const speak = () => {
    s.recordings.stop();
    s.tts.speak(item.en, { rate: sess.rate, voiceId: settings.ttsVoiceId, onDone: () => {} });
  };
  const playMine = (uri: string) => {
    s.tts.stop();
    s.recordings.play(uri);
  };
  const record = (persist: boolean) => {
    stopPlayback(); // 마이크가 열려 있는 동안 스피커에서 소리가 나지 않게
    setPhase("recording");
    setSecs(0);
    timer.current = setInterval(() => setSecs((x) => x + 1), 1000);
    handle.current = s.stt.listen(
      {
        onFinal: async (text, uri) => {
          clearInterval(timer.current);
          if (uri) {
            sess.addRecording(uri);
            setLastUri(uri);
          }
          if (!text) return setPhase("empty");
          const r = compareSentence(item.en, text, hints.aliases, hints.wildcards);
          setResult(r);
          setPhase("result");
          sess.setShadowResult(idx, { score: r.score, verdict: r.verdict, recognized: text });
          await autosave("shadow attempt", () => s.repos.progress.recordShadow(lessonId, idx, r.score, r.verdict));
        },
        onError: (code) => {
          clearInterval(timer.current);
          setPhase("ready");
          if (code === "PERMISSION_DENIED" || code === "NOT_SUPPORTED") mic.report(code);
          else if (code === "NETWORK") mic.report("OFFLINE_REMOTE");
          else setPhase("empty");
        },
      },
      { persist, outputDirectory: s.recordings.dirUri(), contextualStrings: [item.en] },
    );
  };
  const recording = phase === "recording" || phase === "stopping";
  const stopRec = () => {
    clearInterval(timer.current);
    setPhase("stopping");
    handle.current?.stop(); // 결과는 onFinal 로 온다
  };
  /** 다른 문장·다음 단계로 이동: 녹음 중이면 버리고(결과 표시·저장 없음) 재생도 멈춘다 */
  const discard = () => {
    mic.cancel();
    handle.current?.cancel();
    clearInterval(timer.current);
    stopPlayback();
  };
  const go = (i: number) => {
    discard();
    setIdx(i);
    setPhase("ready");
    setResult(null);
    setLastUri(null);
  };
  const finish = () => {
    discard();
    setPhase((p) => (p === "recording" || p === "stopping" ? "ready" : p));
    sess.setStep("roleplay");
    s.nav.push(routeForStep(lessonId, "roleplay"));
  };
  const best = sess.shadowResults[idx]?.bestScore;
  const [front, back] = splitSentence(item.en, item.splitAt);

  const card = (
    <Screen>
      <H1>{ko.shadow.title(idx + 1, lesson.shadowing.length)}</H1>
      <Text testID="shadow-en" style={{ fontSize: 20, fontWeight: "600" }}>{item.en}</Text>
      <P testID="shadow-ko" style={{ color: theme.sub }}>{item.ko}</P>
      <P testID="shadow-tip">💡 {item.tipKo}</P>
      <SpeedToggle />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <Button kind="secondary" testID="shadow-listen" label={phase === "result" ? ko.shadow.listenAgain : ko.shadow.listen} disabled={recording} onPress={speak} />
        {recording ? (
          <MicButton testID="shadow-stop" state={phase === "stopping" ? "waiting" : "listening"} onPress={stopRec} />
        ) : (
          <MicButton testID="shadow-record" state={mic.button} onPress={() => mic.run(record)} />
        )}
        {phase === "recording" && <P testID="shadow-secs" style={{ color: theme.sub }}>{ko.shadow.seconds(secs)}</P>}
      </View>
      {phase === "empty" && <P testID="shadow-empty" style={{ color: theme.retry }}>{ko.shadow.sayAgain}</P>}
      {phase === "result" && result && (
        <View testID="shadow-result" style={{ gap: 8 }}>
          <VerdictBadge verdict={result.verdict} score={result.score} />
          <WordDiff result={result} testID="shadow-diff" />
          {result.verdict === "almost" && <P testID="suggest-slow">{ko.shadow.suggestSlow}</P>}
          {result.verdict === "retry" && <P testID="suggest-split">{ko.shadow.suggestSplit(front, back)}</P>}
          {best !== undefined && <P testID="shadow-best">{ko.shadow.best(best)}</P>}
          <P style={{ color: theme.sub, fontSize: 13 }}>{ko.shadow.note}</P>
          {mic.persist && lastUri ? (
            <Button kind="secondary" testID="shadow-myvoice" label={ko.shadow.myVoice} onPress={() => playMine(lastUri)} />
          ) : !mic.persist ? (
            <P testID="shadow-myvoice-unsupported" style={{ color: theme.sub }}>{ko.shadow.myVoiceUnsupported}</P>
          ) : null}
        </View>
      )}
      {idx < lesson.shadowing.length - 1 ? (
        <Button kind="secondary" testID="shadow-next" label={ko.shadow.next} onPress={() => go(idx + 1)} />
      ) : null}
      <Button testID="shadow-finish" label={ko.shadow.finish} onPress={finish} />
      <MicPermissionModal issue={!recording ? mic.issue : null} onClose={mic.close} onOpenSettings={s.openSettings} />
    </Screen>
  );
  if (layout === "phone") return card;
  const list = (
    <Screen>
      {lesson.shadowing.map((it, i) => {
        const r = sess.shadowResults[i];
        return (
          <ListItem key={i} testID={`shadow-item-${i}`} selected={i === idx} onPress={() => go(i)}>
            <Text numberOfLines={1}>{`${i + 1}. ${it.en}`}</Text>
            {r && <Text style={{ color: VERDICT_COLOR[r.verdict] }}>{`${ko.verdict[r.verdict]} · ${ko.shadow.best(r.bestScore)}`}</Text>}
          </ListItem>
        );
      })}
    </Screen>
  );
  return <TwoPane layout={layout} left={list} right={card} />;
}
