// TASK-031 공통 UI: useLayout(600 기준), 테마, VerdictBadge(색+글자), TwoPane, Button(최소 48)
import React, { useContext, useRef, useState } from "react";
import { AccessibilityRole, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextStyle, useWindowDimensions, View, ViewStyle } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import type { Verdict } from "../lib/compare/align";
import { ko } from "../i18n/ko";

export const TABLET_MIN = 600;
export type LayoutKind = "phone" | "tablet";
export const layoutFor = (w: number, h: number): LayoutKind => (Math.min(w, h) >= TABLET_MIN ? "tablet" : "phone");
export function useLayout(): LayoutKind {
  const { width, height } = useWindowDimensions();
  return layoutFor(width, height);
}

export const theme = {
  bg: "#FFFFFF",
  text: "#1B1B1F",
  sub: "#5E5E66",
  primary: "#2457C5",
  border: "#D9D9E0",
  pass: "#1E7B34",
  almost: "#8A6100",
  retry: "#B3261E",
  missing: "#B3261E",
  substituted: "#8A6100",
  touch: 48,
};

export const VERDICT_COLOR: Record<Verdict, string> = { pass: theme.pass, almost: theme.almost, retry: theme.retry };

/** 판정은 색 + 글자 병행 (NFR-07) */
export function VerdictBadge({ verdict, score }: { verdict: Verdict; score?: number }) {
  const label = ko.verdict[verdict];
  return (
    <View testID={`verdict-${verdict}`} style={[s.badge, { borderColor: VERDICT_COLOR[verdict] }]} accessibilityLabel={label}>
      <Text style={[s.badgeText, { color: VERDICT_COLOR[verdict] }]}>
        {label}
        {score !== undefined ? ` · ${ko.shadow.score(score)}` : ""}
      </Text>
    </View>
  );
}

export function Button({ label, onPress, disabled, kind = "primary", testID, style }: {
  label: string; onPress?: () => void; disabled?: boolean; kind?: "primary" | "secondary"; testID?: string; style?: ViewStyle | false;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [s.btn, kind === "primary" ? s.btnPrimary : s.btnSecondary, disabled && s.btnDisabled, pressed && { opacity: 0.8 }, style]}
    >
      <Text style={[s.btnText, kind === "primary" ? { color: "#fff" } : { color: theme.primary }]}>{label}</Text>
    </Pressable>
  );
}

export function TwoPane({ left, right, layout }: { left: React.ReactNode; right: React.ReactNode; layout: LayoutKind }) {
  if (layout === "phone")
    return (
      <View testID="layout-phone" style={{ flex: 1 }}>
        {left}
        {right}
      </View>
    );
  return (
    <View testID="layout-tablet" style={{ flex: 1, flexDirection: "row" }}>
      <View style={{ flex: 1, borderRightWidth: StyleSheet.hairlineWidth, borderColor: theme.border }}>{left}</View>
      <View style={{ flex: 1 }}>{right}</View>
    </View>
  );
}

const NO_INSETS = { top: 0, right: 0, bottom: 0, left: 0 };
/** 안전 영역. Provider 밖에서는 모두 0 (useSafeAreaInsets 는 예외를 던진다) */
export const useInsets = () => useContext(SafeAreaInsetsContext) ?? NO_INSETS;

/** 새 화면은 이 부품을 쓰면 좌우·아래 안전 영역이 지켜진다. 위쪽은 불투명 헤더가 맡는다 (iter-04 ADR-026) */
export function Screen({ children, scroll = true, maxWidth }: { children: React.ReactNode; scroll?: boolean; maxWidth?: number }) {
  const insets = useInsets();
  const pad = { paddingTop: 16, paddingLeft: Math.max(16, insets.left), paddingRight: Math.max(16, insets.right), paddingBottom: 16 + insets.bottom };
  const inner = <View style={[{ ...pad, gap: 12 }, maxWidth ? { maxWidth, width: "100%", alignSelf: "center" } : null]}>{children}</View>;
  return scroll ? <ScrollView style={{ flex: 1, backgroundColor: theme.bg }}>{inner}</ScrollView> : <View style={{ flex: 1, backgroundColor: theme.bg }}>{inner}</View>;
}

/**
 * 키보드가 올라오면 그만큼 아래를 비운다 (iter-02 §4.1).
 * KeyboardAvoidingView 는 화면 위치를 모르므로, 헤더 높이 등 자기 위치를 재서 offset 으로 준다. [가정] 실기기 확인 TASK-068
 */
export function KeyboardSafe({ children }: { children: React.ReactNode }) {
  const ref = useRef<React.ComponentRef<typeof View>>(null);
  const [offset, setOffset] = useState(0);
  return (
    <View ref={ref} style={{ flex: 1, backgroundColor: theme.bg }} onLayout={() => ref.current?.measureInWindow((_x, y) => setOffset(y))}>
      <KeyboardAvoidingView testID="keyboard-safe" style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={offset}>
        {children}
      </KeyboardAvoidingView>
    </View>
  );
}

/** 누를 수 있는 목록 항목 (44pt 이상, iter-02 §4.5) */
export function ListItem({ children, onPress, selected = false, disabled = false, testID, accessibilityRole = "button", style }: {
  children: React.ReactNode; onPress(): void; selected?: boolean; disabled?: boolean; testID?: string; accessibilityRole?: AccessibilityRole; style?: ViewStyle;
}) {
  return (
    <Pressable testID={testID} accessibilityRole={accessibilityRole} accessibilityState={{ selected, disabled }} disabled={disabled} onPress={onPress}
      style={[s.item, selected && s.itemOn, style]}>
      {children}
    </Pressable>
  );
}
/** 누를 수 없는 목록 항목: 테두리 없이 현재 항목만 굵게 */
export function ListRow({ children, current = false, testID }: { children: React.ReactNode; current?: boolean; testID?: string }) {
  return (
    <View testID={testID} style={{ paddingVertical: 8, paddingHorizontal: 10 }}>
      <Text style={{ color: theme.text, fontWeight: current ? "700" : "400" }}>{children}</Text>
    </View>
  );
}

export const H1 = ({ children, testID }: { children: React.ReactNode; testID?: string }) => <Text testID={testID} accessibilityRole="header" style={s.h1}>{children}</Text>;
export const H2 = ({ children }: { children: React.ReactNode }) => <Text accessibilityRole="header" style={s.h2}>{children}</Text>;
export const P = ({ children, style, testID }: { children: React.ReactNode; style?: TextStyle; testID?: string }) => <Text testID={testID} style={[s.p, style]}>{children}</Text>;

export function Toggle({ label, value, onChange, testID }: { label: string; value: boolean; onChange(v: boolean): void; testID?: string }) {
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: value }} accessibilityLabel={label} testID={testID} onPress={() => onChange(!value)} style={s.toggle}>
      <Text style={s.p}>{label}</Text>
      <Text style={[s.p, { color: value ? theme.primary : theme.sub }]}>{value ? ko.settings.on : ko.settings.off}</Text>
    </Pressable>
  );
}

export function Segmented<T extends string>({ options, value, onChange, testIDPrefix }: { options: { value: T; label: string }[]; value: T; onChange(v: T): void; testIDPrefix?: string }) {
  return (
    <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }} accessibilityRole="tablist">
      {options.map((o) => (
        <Pressable
          key={o.value}
          accessibilityRole="tab"
          accessibilityState={{ selected: o.value === value }}
          accessibilityLabel={o.label}
          testID={testIDPrefix ? `${testIDPrefix}-${o.value}` : undefined}
          onPress={() => onChange(o.value)}
          style={[s.seg, o.value === value && s.segOn]}
        >
          <Text style={{ color: o.value === value ? "#fff" : theme.text }}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  badge: { borderWidth: 2, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, alignSelf: "flex-start" },
  badgeText: { fontWeight: "700" },
  btn: { minHeight: theme.touch, minWidth: theme.touch, paddingHorizontal: 16, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  btnPrimary: { backgroundColor: theme.primary },
  btnSecondary: { backgroundColor: "#fff", borderWidth: 1, borderColor: theme.primary },
  btnDisabled: { opacity: 0.4 },
  btnText: { fontSize: 16, fontWeight: "600" },
  h1: { fontSize: 24, fontWeight: "700", color: theme.text },
  h2: { fontSize: 18, fontWeight: "700", color: theme.text },
  p: { fontSize: 16, color: theme.text },
  item: { minHeight: theme.touch, justifyContent: "center", padding: 10, borderRadius: 8, borderWidth: 1, borderColor: theme.border },
  itemOn: { borderWidth: 2, borderColor: theme.primary },
  toggle: { minHeight: theme.touch, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  seg: { minHeight: theme.touch, paddingHorizontal: 16, borderRadius: 24, borderWidth: 1, borderColor: theme.border, justifyContent: "center" },
  segOn: { backgroundColor: theme.primary, borderColor: theme.primary },
});
