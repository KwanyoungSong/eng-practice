// S17 튜토리얼 (REQ-028, iter-05 §4.3): 4쪽. 본문만 스크롤하고 버튼은 아래에 고정한다
import React, { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, ScrollView, Text, View } from "react-native";
import { ko } from "../i18n/ko";
import { useServices } from "../services/context";
import { autosave } from "../services/autosave";
import { useSettingsStore } from "../state/settingsStore";
import { MicGlyph } from "../components/MicButton";
import { Button, P, theme, useInsets } from "../components/ui";

const PAGES = ko.tutorial.pages;
const MAX_WIDTH = 600;

const Chip = ({ children }: { children: string }) => (
  <Text style={{ borderWidth: 1, borderColor: theme.primary, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, color: theme.primary, fontSize: 15, fontWeight: "600" }}>{children}</Text>
);
const flow = (names: readonly string[]) =>
  names.flatMap((n, i) => [...(i > 0 ? [<Text key={`a${i}`} style={{ color: theme.sub, fontSize: 18 }}>→</Text>] : []), <Chip key={n}>{n}</Chip>]);

/** 쪽마다의 그림. 본문이 같은 내용을 말하므로 화면 낭독기에는 읽히지 않는다 */
const PICTURES = [
  () => flow(ko.tutorial.flow),
  () => (
    <>
      <MicGlyph state="idle" />
      <Text style={{ color: theme.sub, fontSize: 18 }}>→</Text>
      <MicGlyph state="listening"><Text style={{ color: "#fff", fontSize: 16, fontWeight: "600" }}>{ko.mic.done}</Text></MicGlyph>
    </>
  ),
  () => [ko.roleplay.hint, ko.roleplay.keyboard, ko.roleplay.edit].map((n) => <Chip key={n}>{n}</Chip>),
  () => flow(ko.tutorial.cardFlow),
];

export function TutorialScreen({ fromSettings = false }: { fromSettings?: boolean }) {
  const s = useServices();
  const insets = useInsets();
  const [page, setPage] = useState(0);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const title = useRef<React.ComponentRef<typeof Text>>(null);
  const moved = useRef(false);
  const closing = useRef(false);

  useEffect(() => {
    if (!moved.current) return; // 처음 열 때는 화면 낭독기가 헤더부터 읽게 둔다
    scroll.current?.scrollTo({ y: 0, animated: false });
    if (title.current) AccessibilityInfo.sendAccessibilityEvent(title.current, "focus");
  }, [page]);

  const go = (d: 1 | -1) => {
    moved.current = true;
    setPage((p) => Math.min(PAGES.length - 1, Math.max(0, p + d)));
  };
  const close = async () => {
    if (closing.current) return;
    closing.current = true;
    if (fromSettings) return s.nav.back();
    // 화면 상태를 먼저 바꿔 저장에 실패해도 홈으로 갈 수 있다. 그때는 다음 실행에서 한 번 더 보인다
    useSettingsStore.setState((x) => ({ settings: { ...x.settings, tutorialPending: false } }));
    await autosave("tutorial seen", () => s.repos.settings.set("tutorialPending", false));
    s.nav.replace("/");
  };

  const last = page === PAGES.length - 1;
  const side = { paddingLeft: Math.max(16, insets.left), paddingRight: Math.max(16, insets.right) };
  const column = { width: "100%", maxWidth: MAX_WIDTH, alignSelf: "center" } as const;
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <ScrollView testID="tut-scroll" ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ paddingVertical: 16, ...side }}>
        <View style={{ ...column, gap: 16 }}>
          <P testID="tut-page" style={{ color: theme.sub }}>{ko.tutorial.pageOf(page + 1, PAGES.length)}</P>
          <Text testID="tut-title" ref={title} accessibilityRole="header" style={{ fontSize: 24, fontWeight: "700", color: theme.text }}>{PAGES[page].title}</Text>
          <View testID={`tut-picture-${page + 1}`} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, paddingVertical: 8 }}>
            {PICTURES[page]()}
          </View>
          <P testID="tut-body" style={{ lineHeight: 24 }}>{PAGES[page].body}</P>
          {last && <Text testID="tut-footnote" style={{ fontSize: 13, color: theme.sub }}>{ko.tutorial.footnote}</Text>}
        </View>
      </ScrollView>
      <View testID="tut-buttons" style={{ borderTopWidth: 1, borderColor: theme.border, paddingTop: 12, paddingBottom: 12 + insets.bottom, ...side }}>
        <View style={{ ...column, flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {fromSettings ? (
            <Button kind="secondary" testID="tut-close" label={ko.common.close} onPress={close} />
          ) : (
            <Button kind="secondary" testID="tut-skip" label={ko.tutorial.skip} onPress={close} />
          )}
          {page > 0 && <Button kind="secondary" testID="tut-prev" label={ko.tutorial.prev} onPress={() => go(-1)} />}
          {!last && <Button testID="tut-next" label={ko.common.next} onPress={() => go(1)} />}
          {last && !fromSettings && <Button testID="tut-start" label={ko.tutorial.start} onPress={close} />}
        </View>
      </View>
    </View>
  );
}
