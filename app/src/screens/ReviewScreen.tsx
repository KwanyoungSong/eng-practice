// S10 복습 세션 (REQ-014): 오늘 카드 순서 → 말하기 → 단어 비교 → SRS 갱신
import React, { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { ko } from "../i18n/ko";
import { autosave } from "../services/autosave";
import { useServices } from "../services/context";
import { useSettingsStore } from "../state/settingsStore";
import { useLessonSession } from "../state/lessonSession";
import type { ReviewCard } from "../data/repos/review";
import { compareSentence, CompareResult } from "../lib/compare/align";
import { compareHintsFor } from "../lib/compare/hints";
import { ListenHandle, VOICE_END_SILENCE_MS } from "../services/speech";
import { routeForStep } from "../lib/lessonFlow";
import { Button, H1, ListRow, P, Screen, theme, TwoPane, useLayout, VerdictBadge } from "../components/ui";
import { WordDiff } from "../components/WordDiff";
import { MicPermissionModal } from "../components/MicPermissionModal";
import { useMicCheck } from "../components/useMicCheck";
import { MicButton } from "../components/MicButton";

export function ReviewScreen({ from, lessonId }: { from?: string; lessonId?: string }) {
  const s = useServices();
  const layout = useLayout();
  const settings = useSettingsStore((x) => x.settings);
  const setStep = useLessonSession((x) => x.setStep);
  const mic = useMicCheck();
  const [cards, setCards] = useState<ReviewCard[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [res, setRes] = useState<{ r: CompareResult; /** 저장 실패면 null */ card: ReviewCard | null } | null>(null);
  /** stopping = "다 말했어요"를 누르고 결과를 기다림 */
  const [say, setSay] = useState<"off" | "listening" | "stopping">("off");
  const listening = say !== "off";
  const [again, setAgain] = useState(false);
  const handle = useRef<ListenHandle | null>(null);
  /** 말하기의 순번. 그만두면 늘려서 늦게 온 결과를 버린다 (S09 saySeq 와 같은 방식) */
  const saySeq = useRef(0);
  const stopPlayback = () => {
    s.tts.stop();
    s.recordings.stop();
  };
  useEffect(() => {
    s.repos.reviews.due(s.today()).then(setCards);
    return () => {
      handle.current?.cancel();
      stopPlayback();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s]);

  const finish = () => {
    stopPlayback();
    if (from === "routine" && lessonId) {
      setStep("listen");
      s.nav.replace(routeForStep(lessonId, "listen"));
    } else s.nav.back();
  };
  if (!cards) return <Screen><P>{ko.common.loading}</P></Screen>;
  if (cards.length === 0)
    return (
      <Screen>
        <H1>{ko.review.title}</H1>
        <P testID="review-none">{ko.review.none}</P>
        <Button kind="secondary" testID="review-cards" label={ko.review.cards} onPress={() => s.nav.push("/review/cards")} />
        <Button testID="review-finish" label={ko.review.finish} onPress={finish} />
      </Screen>
    );
  const card = cards[idx];
  const speak = () => {
    stopPlayback(); // 정답 음성이 내 발화로 채점되지 않게 (iter-03 §8.2)
    setSay("listening");
    setAgain(false);
    const my = ++saySeq.current;
    handle.current = s.stt.listen({
      onFinal: async (text) => {
        if (my !== saySeq.current) return;
        setSay("off");
        if (!text) return setAgain(true); // 빈 인식은 채점하지 않는다 (카드 그대로)
        const lesson = await s.content.getLesson(card.sourceLessonId).catch(() => null); // 레슨이 없으면 문장만으로 비교
        const hints = lesson ? compareHintsFor(lesson, card.backEn) : {};
        const r = compareSentence(card.backEn, text, hints.aliases, hints.wildcards);
        const updated = await autosave("review result", () => s.repos.reviews.applyResult(card.id, r.score, s.today()));
        setRes({ r, card: updated ?? null });
      },
      onError: (code) => {
        if (my !== saySeq.current) return;
        setSay("off");
        if (code === "PERMISSION_DENIED" || code === "NOT_SUPPORTED") mic.report(code);
        else if (code === "NETWORK") mic.report("OFFLINE_REMOTE");
        else setAgain(true);
      },
    }, { endSilenceMs: VOICE_END_SILENCE_MS });
  };
  const stop = () => {
    setSay("stopping");
    handle.current?.stop(); // 결과는 onFinal 로 온다
  };
  /** 채점하지 않는다. 카드와 다음 복습일은 그대로다 (ISS-052) */
  const cancel = () => {
    saySeq.current++;
    handle.current?.cancel();
    setSay("off");
  };
  const next = () => {
    mic.cancel();
    stopPlayback();
    setRes(null);
    if (idx + 1 < cards.length) setIdx(idx + 1);
    else finish();
  };

  const main = (
    <Screen>
      <H1>{`${ko.review.title} ${idx + 1}/${cards.length}`}</H1>
      <P testID="review-front" style={{ fontSize: 20, fontWeight: "700" }}>{card.frontKo}</P>
      <P style={{ color: theme.sub }}>{card.contextKo}</P>
      <Button kind="secondary" testID="review-listen" label={ko.review.listen} disabled={listening} onPress={() => s.tts.speak(card.backEn, { rate: settings.ttsRate, voiceId: settings.ttsVoiceId, onDone: () => {} })} />
      {!res && (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          {listening ? (
            <>
              <MicButton testID="review-stop" state={say === "stopping" ? "waiting" : "listening"} onPress={stop} />
              <Button kind="secondary" testID="review-cancel" label={ko.review.cancel} onPress={cancel} />
            </>
          ) : (
            <MicButton testID="review-speak" state={mic.button} onPress={() => mic.run(speak)} />
          )}
        </View>
      )}
      {again && <P testID="review-empty" style={{ color: theme.retry }}>{ko.review.sayAgain}</P>}
      {res && (
        <View testID="review-result" style={{ gap: 6 }}>
          <VerdictBadge verdict={res.r.verdict} score={res.r.score} />
          <P>{`${ko.review.answer}: ${card.backEn}`}</P>
          <WordDiff result={res.r} />
          {res.card ? <P testID="review-next-date">{ko.review.nextDate(res.card.nextReviewDate)}</P> : <P testID="review-save-failed" style={{ color: theme.retry }}>{ko.review.saveFailed}</P>}
          <Button testID="review-next" label={idx + 1 < cards.length ? ko.review.next : ko.review.finish} onPress={next} />
        </View>
      )}
      <MicPermissionModal issue={mic.issue} onClose={mic.close} onOpenSettings={s.openSettings} />
    </Screen>
  );
  if (layout === "phone") return main;
  const list = (
    <Screen>
      {cards.map((c, i) => (
        <ListRow key={c.id} testID={`review-row-${i}`} current={i === idx}>{`${i + 1}. ${c.frontKo}`}</ListRow>
      ))}
    </Screen>
  );
  return <TwoPane layout={layout} left={list} right={main} />;
}
