// S11 복습 카드 목록·삭제 (REQ-013)
import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { ko } from "../i18n/ko";
import { useServices } from "../services/context";
import { useLoad } from "../components/useLoad";
import { Button, H1, P, Screen, theme, TwoPane, useLayout } from "../components/ui";

export function ReviewCardsScreen() {
  const s = useServices();
  const layout = useLayout();
  const { data: cards, reload } = useLoad(() => s.repos.reviews.all(), [s]);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  if (!cards) return <Screen><P>{ko.common.loading}</P></Screen>;
  const remove = async (id: string) => {
    await s.repos.reviews.remove(id);
    setConfirming(null);
    await reload();
  };
  const row = (c: (typeof cards)[number]) => (
    <View key={c.id} testID={`card-${c.id}`} style={{ borderWidth: 1, borderColor: theme.border, borderRadius: 10, padding: 12, gap: 4 }}>
      <Pressable onPress={() => setSelected(c.id)}>
        <Text style={{ fontSize: 17, fontWeight: "600" }}>{c.backEn}</Text>
        <Text style={{ color: theme.sub }}>{`${ko.review.source(c.sourceLessonId)} · ${ko.review.created(c.createdAt)} · ${ko.review.nextDate(c.nextReviewDate)}`}</Text>
      </Pressable>
      {confirming === c.id ? (
        <View style={{ gap: 6 }}>
          <P>{ko.review.confirmDelete}</P>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Button testID={`card-confirm-${c.id}`} label={ko.common.delete} onPress={() => remove(c.id)} />
            <Button kind="secondary" label={ko.common.cancel} onPress={() => setConfirming(null)} />
          </View>
        </View>
      ) : (
        <Button kind="secondary" testID={`card-delete-${c.id}`} label={ko.common.delete} onPress={() => setConfirming(c.id)} />
      )}
    </View>
  );
  const list = (
    <Screen>
      <H1>{ko.review.cards}</H1>
      {cards.length === 0 ? <P testID="cards-empty">{ko.review.cardsEmpty}</P> : cards.map(row)}
    </Screen>
  );
  if (layout === "phone") return list;
  const sel = cards.find((c) => c.id === selected);
  return <TwoPane layout={layout} left={list} right={<Screen>{sel ? <><P>{sel.frontKo}</P><P>{sel.contextKo}</P><P>{sel.backEn}</P></> : null}</Screen>} />;
}
