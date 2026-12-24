// 단어 비교 결과 표시: 색 + 밑줄/취소선 (색만으로 구분하지 않음, NFR-07)
import React from "react";
import { Text } from "react-native";
import type { CompareResult } from "../lib/compare/align";
import { theme } from "./ui";

export function WordDiff({ result, testID }: { result: CompareResult; testID?: string }) {
  return (
    <Text testID={testID} style={{ fontSize: 18, lineHeight: 28 }}>
      {result.words.map((w, i) => (
        <Text
          key={i}
          testID={`word-${i}-${w.status}`}
          accessibilityLabel={w.status === "match" ? w.text : `${w.text} (${w.status === "missing" ? "빠짐" : "다름"})`}
          style={
            w.status === "match"
              ? { color: result.verdict === "pass" ? theme.pass : theme.text }
              : w.status === "missing"
                ? { color: theme.missing, textDecorationLine: "line-through", fontWeight: "700" }
                : { color: theme.substituted, textDecorationLine: "underline", fontWeight: "700" }
          }
        >
          {w.text}
          {i < result.words.length - 1 ? " " : ""}
        </Text>
      ))}
    </Text>
  );
}
