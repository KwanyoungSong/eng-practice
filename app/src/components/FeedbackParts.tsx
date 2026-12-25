// 피드백 표시 부품 (iter-03 ADR-020, §4.6): S09 피드백(prefix "fb")과 S13 대화 기록(prefix "cd")이 함께 쓴다.
// 여기에는 표시만 둔다. 요청·저장·말하기는 FeedbackScreen 이 맡는다.
import React from "react";
import { View } from "react-native";
import { ko } from "../i18n/ko";
import type { Correction, CriterionResult, FeedbackData } from "../data/repos/conversation";
import type { Lesson } from "../content/schema";
import { P, theme } from "./ui";
import { KoreanNote } from "./KoreanNote";

type Prefix = "fb" | "cd";

/** 저장된 순서대로. 레슨이나 조건을 찾지 못하면 ID만 보인다 */
export function CriteriaList({ prefix, criteria, lesson }: { prefix: Prefix; criteria: CriterionResult[]; lesson: Lesson | null }) {
  return (
    <View style={{ gap: 6 }}>
      {criteria.map((c) => {
        const desc = lesson?.scenario.successCriteria.find((x) => x.id === c.id)?.descriptionKo;
        return (
          <View key={c.id} testID={`${prefix}-crit-${c.id}`}>
            <P>{`${c.met ? "✓ " + ko.feedback.met : "✗ " + ko.feedback.notMet} · ${c.id}${desc ? ` ${desc}` : ""}`}</P>
            {c.quote ? <P style={{ color: theme.sub }}>“{c.quote}”</P> : null}
          </View>
        );
      })}
    </View>
  );
}

export function GoodPoint({ prefix, goodPoint }: { prefix: Prefix; goodPoint: FeedbackData["goodPoint"] }) {
  return (
    <>
      {goodPoint.quote ? <P>{`“${goodPoint.quote}”`}</P> : null}
      <KoreanNote testID={`${prefix}-ko-good`} textTestID={`${prefix}-good-explain`} text={goodPoint.explanationKo} />
    </>
  );
}

export function CorrectionBody({ prefix, index, correction: c, level, showMeaning = false, open, onOpen }: {
  prefix: Prefix; index: number; correction: Correction;
  /** 초급에는 "더 자연스러운 표현"을 보이지 않는다 */
  level: string;
  showMeaning?: boolean; open?: boolean; onOpen?(): void;
}) {
  return (
    <>
      <P>{`${ko.feedback.original}: “${c.original}”`}</P>
      <P style={{ fontWeight: "700" }}>{`${ko.feedback.corrected}: ${c.corrected}`}</P>
      {level !== "BEG" && <P>{`${ko.feedback.natural}: ${c.natural}`}</P>}
      {showMeaning && c.meaningKo ? <P testID={`${prefix}-meaning-${index}`}>{`${ko.feedback.meaning}: ${c.meaningKo}`}</P> : null}
      <KoreanNote testID={`${prefix}-ko-${index}`} textTestID={`${prefix}-explain-${index}`} text={`${ko.feedback.explain}: ${c.explanationKo}`} open={open} onOpen={onOpen} />
    </>
  );
}

export function NoCorrections({ prefix, alternative }: { prefix: Prefix; alternative: FeedbackData["noCorrectionAlternative"] }) {
  return (
    <View testID={`${prefix}-no-corrections`}>
      <P>{ko.feedback.noCorrections}</P>
      {alternative && (
        <>
          <P>{`${ko.feedback.alternative}: ${alternative.en}`}</P>
          <KoreanNote testID={`${prefix}-ko-alt`} textTestID={`${prefix}-alt-explain`} text={alternative.explanationKo} />
        </>
      )}
    </View>
  );
}
