// S10 복습 세션 (REQ-014): 오늘 카드 순서 → 말하기 → 단어 비교 → SRS 갱신
import React, { useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { ko } from "../i18n/ko";
import { useServices } from "../services/context";
import { useSettingsStore } from "../state/settingsStore";
import { useLessonSession } from "../state/lessonSession";
import type { ReviewCard } from "../data/repos/review";
import { compareSentence, CompareResult } from "../lib/compare/align";
import { routeForStep } from "../lib/lessonFlow";
import { Button, H1, P, Screen, theme, TwoPane, useLayout, VerdictBadge } from "../components/ui";
import { WordDiff } from "../components/WordDiff";
import { MicPermissionModal } from "../components/MicPermissionModal";
import { useMicCheck } from "../components/useMicCheck";

export function ReviewScreen({ from, lessonId }: { from?: string; lessonId?: string }) {
  const s = useServices();
  const layout = useLayout();
  const settings = useSettingsStore((x) => x.settings);
  const setStep = useLessonSession((x) => x.setStep);
  const mic = useMicCheck();
  const [cards, setCards] = useState<ReviewCard[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [res, setRes] = useState<{ r: CompareResult; card: ReviewCard } | null>(null);
  const [listening, setListening] = useState(false);
  const handle = useRef<{ stop(): void } | null>(null);
  useEffect(() => {
    s.repos.reviews.due(s.today()).then(setCards);
    return () => handle.current?.stop();
  }, [s]);

  const finish = () => {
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
    if (!mic.micOk) return mic.setIssue(mic.issue);
    setListening(true);
    handle.current = s.stt.listen({
      onFinal: async (text) => {
        setListening(false);
        const r = compareSentence(card.backEn, text);
        const updated = await s.repos.reviews.applyResult(card.id, r.score, s.today());
        setRes({ r, card: updated });
      },
      onError: (code) => {
        setListening(false);
        if (code === "PERMISSION_DENIED" || code === "NOT_SUPPORTED") mic.setIssue(code);
      },
    });
  };
  const next = () => {
    setRes(null);
    if (idx + 1 < cards.length) setIdx(idx + 1);
    else finish();
  };

  const main = (
    <Screen>
      <H1>{`${ko.review.title} ${idx + 1}/${cards.length}`}</H1>
      <P testID="review-front" style={{ fontSize: 20, fontWeight: "700" }}>{card.frontKo}</P>
      <P style={{ color: theme.sub }}>{card.contextKo}</P>
      <Button kind="secondary" testID="review-listen" label={ko.review.listen} onPress={() => s.tts.speak(card.backEn, { rate: settings.ttsRate, voiceId: settings.ttsVoiceId, onDone: () => {} })} />
      {!res && <Button testID="review-speak" label={listening ? ko.roleplay.listening : ko.review.speak} disabled={listening} onPress={speak} />}
      {res && (
        <View testID="review-result" style={{ gap: 6 }}>
          <VerdictBadge verdict={res.r.verdict} score={res.r.score} />
          <P>{`${ko.review.answer}: ${card.backEn}`}</P>
          <WordDiff result={res.r} />
          <P testID="review-next-date">{ko.review.nextDate(res.card.nextReviewDate)}</P>
          <Button testID="review-next" label={idx + 1 < cards.length ? ko.review.next : ko.review.finish} onPress={next} />
        </View>
      )}
      <MicPermissionModal issue={mic.checked ? mic.issue : null} onClose={() => mic.setIssue(null)} onOpenSettings={s.openSettings} />
    </Screen>
  );
  if (layout === "phone") return main;
  const list = (
    <Screen>
      {cards.map((c, i) => (
        <Pressable key={c.id} style={{ padding: 10, borderRadius: 8, borderWidth: i === idx ? 2 : 1, borderColor: i === idx ? theme.primary : theme.border }}>
          <Text>{`${i + 1}. ${c.frontKo}`}</Text>
        </Pressable>
      ))}
    </Screen>
  );
  return <TwoPane layout={layout} left={list} right={main} />;
}
