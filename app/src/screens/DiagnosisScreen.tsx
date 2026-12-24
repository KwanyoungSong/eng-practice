// S02 레벨 진단 6문항 (REQ-001)
import React, { useMemo, useState } from "react";
import { View } from "react-native";
import { ko } from "../i18n/ko";
import { useServices } from "../services/context";
import { useSettingsStore } from "../state/settingsStore";
import { Answers, recommendLevel } from "../lib/diagnosis";
import { Button, H1, H2, P, Screen, TwoPane, useLayout } from "../components/ui";

export function DiagnosisScreen() {
  const s = useServices();
  const layout = useLayout();
  const setLevel = useSettingsStore((x) => x.setLevel);
  const update = useSettingsStore((x) => x.update);
  const items = s.diagnosis.items;
  const [answers, setAnswers] = useState<Answers>({});
  const idx = Object.keys(answers).length;
  const done = idx >= items.length;
  const rec = useMemo(() => (done ? recommendLevel(items, answers) : null), [done, items, answers]);

  const answer = (v: boolean) => setAnswers((a) => ({ ...a, [items[idx].id]: v }));
  const startWith = async () => {
    if (!rec) return;
    await setLevel(s.repos.settings, rec.level);
    await update(s.repos.settings, "onboarded", true);
    s.nav.replace("/");
  };

  const list = (
    <View style={{ padding: 16, gap: 4 }}>
      {items.map((it, i) => (
        <P key={it.id} testID={`dx-row-${it.id}`}>
          {i + 1}. {it.id in answers ? (answers[it.id] ? "✓ " + ko.diagnosis.can : "✗ " + ko.diagnosis.cannot) : i === idx ? "▶" : "…"}
        </P>
      ))}
    </View>
  );
  const main = (
    <Screen>
      <H1>{ko.diagnosis.title}</H1>
      {!done ? (
        <>
          <P testID="dx-progress">{ko.diagnosis.progress(idx + 1, items.length)}</P>
          <H2>{items[idx].ko}</H2>
          <P>{items[idx].en}</P>
          <Button label={ko.diagnosis.can} onPress={() => answer(true)} testID="dx-can" />
          <Button kind="secondary" label={ko.diagnosis.cannot} onPress={() => answer(false)} testID="dx-cannot" />
        </>
      ) : (
        rec && (
          <>
            <H2>{ko.diagnosis.resultTitle}</H2>
            <P testID="dx-result">{`${ko.levels[rec.level].name} (${ko.levels[rec.level].cefr})`}</P>
            <P>{ko.diagnosis.because}</P>
            {rec.evidence.map((e) => (
              <P key={e.id}>
                “{e.ko}” — {e.en}
              </P>
            ))}
            <Button label={ko.diagnosis.startWith} onPress={startWith} />
            <Button kind="secondary" label={ko.diagnosis.chooseOther} onPress={() => s.nav.push(`/level?recommended=${rec.level}`)} />
          </>
        )
      )}
    </Screen>
  );
  return layout === "tablet" ? <TwoPane layout={layout} left={list} right={main} /> : main;
}
