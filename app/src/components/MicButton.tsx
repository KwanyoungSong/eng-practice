// 말하기 버튼 (iter-05 ADR-033, 30-design §4.2, 20-prd §3.1): 따라 하기·역할극·피드백·복습이 함께 쓴다.
// 상태마다 모양(마이크 / 사각형 / 빗금)이나 글자가 달라 색 없이도 구분된다 (NFR-07).
import React from "react";
import { Pressable, Text, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { ko } from "../i18n/ko";
import { theme } from "./ui";

export type MicState = "idle" | "checking" | "listening" | "waiting" | "disabled" | "unavailable";
export type MicButtonProps = {
  state: MicState;
  onPress(): void;
  testID: string;
  /** idle 이름 바꾸기 (S09만) */
  a11yLabel?: string;
  /** waiting 에서 보이는 글자 */
  waitingText?: string;
  /** 기본 56. 폰 가로에서 48 */
  size?: 56 | 48;
};

const ICON = { idle: "mic.fill", checking: "mic.fill", listening: "stop.fill", waiting: "mic.fill", disabled: "mic.fill", unavailable: "mic.slash.fill" } as const;
const isDim = (s: MicState) => s === "checking" || s === "waiting" || s === "disabled";

/** 둥근 바탕과 아이콘. 튜토리얼에서도 쓴다. 화면 낭독기에는 읽히지 않는다 */
export function MicGlyph({ state, size = 56, children }: { state: MicState; size?: number; children?: React.ReactNode }) {
  return (
    <View
      style={{ minWidth: size, minHeight: size, borderRadius: size / 2, paddingHorizontal: children ? 18 : 0, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", backgroundColor: state === "unavailable" ? theme.sub : theme.primary, opacity: isDim(state) ? 0.4 : 1 }}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <SymbolView name={{ ios: ICON[state] }} size={size === 56 ? 26 : 22} tintColor="#fff" />
      </View>
      {children}
    </View>
  );
}

export function MicButton({ state, onPress, testID, a11yLabel, waitingText = ko.mic.waiting, size = 56 }: MicButtonProps) {
  const inert = isDim(state);
  const name = {
    idle: a11yLabel ?? ko.mic.speakName, checking: ko.mic.checkingName, listening: ko.mic.done, waiting: waitingText, disabled: ko.mic.speakName, unavailable: ko.mic.unavailableName,
  }[state];
  const status = { checking: ko.mic.checking, listening: ko.mic.listening, waiting: waitingText, idle: null, disabled: null, unavailable: null }[state];
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={name} accessibilityState={{ disabled: inert, busy: state === "checking" }} disabled={inert} onPress={onPress}
        style={({ pressed }) => [{ minWidth: size, minHeight: size }, pressed && { opacity: 0.8 }]}>
        <MicGlyph state={state} size={size}>
          {state === "listening" ? <Text style={{ color: "#fff", fontSize: 16, fontWeight: "600" }}>{ko.mic.done}</Text> : null}
        </MicGlyph>
      </Pressable>
      {status && <Text testID={`${testID}-status`} style={{ fontSize: 16, color: theme.sub, flexShrink: 1 }}>{status}</Text>}
    </View>
  );
}
