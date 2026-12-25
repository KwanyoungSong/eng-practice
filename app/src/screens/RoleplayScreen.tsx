// S08 AI 역할극 — 레이아웃과 표시 (턴 루프는 components/useRoleplayLoop)
// 폰: 목표 / 자막(자동 스크롤) / 컨트롤 3단 고정. 태블릿: 왼쪽 자막 + 배너, 오른쪽 힌트·목표 + 하단 컨트롤 (iter-02 §4.1, iter-03 §4.4)
// (REQ-008, 009, 010, 011, 018, 019, NFR-02, NFR-03, NFR-08)
import React, { useEffect, useRef, useState } from "react";
import { ScrollView, Text, TextInput, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ko } from "../i18n/ko";
import { useServices } from "../services/context";
import { useSettingsStore } from "../state/settingsStore";
import { Line, useConversationSession } from "../state/conversationSession";
import { MAX_USER_TEXT } from "../services/tutorApi";
import { turnLatency } from "../lib/latency";
import { basicTokens } from "../lib/compare/normalize";
import type { Lesson } from "../content/schema";
import { Button, H2, KeyboardSafe, P, Screen, theme, TwoPane, useLayout } from "../components/ui";
import { MicPermissionModal } from "../components/MicPermissionModal";
import { useLesson } from "../components/useLesson";
import { ROLEPLAY_TIMING, useRoleplayLoop } from "../components/useRoleplayLoop";

export { ROLEPLAY_TIMING };

/** 힌트 오프라인 대체: 아직 사용자가 쓰지 않은 목표 표현 2개 (REQ-011, 019) */
export function unusedTargets(lesson: Lesson, lines: Line[]): { en: string; ko?: string }[] {
  const said = lines.filter((l) => l.speaker === "user").map((l) => basicTokens(l.text).join(" ")).join(" | ");
  return lesson.targetExpressions.filter((t) => !said.includes(basicTokens(t.en.replace(/…/g, "")).join(" "))).slice(0, 2);
}

export function RoleplayScreen({ lessonId }: { lessonId: string }) {
  const s = useServices();
  const layout = useLayout();
  const { height } = useWindowDimensions();
  const lesson = useLesson(lessonId);
  const settings = useSettingsStore((x) => x.settings);
  const level = settings.level ?? lesson?.level ?? "INT";
  const conv = useConversationSession();
  const loop = useRoleplayLoop(lesson, level);
  const { online, thinking, emptyMsg, sayThis, editing } = loop;

  const [inputMode, setInputMode] = useState<"voice" | "text">(settings.inputMode);
  const [aiSubs, setAiSubs] = useState(settings.subtitlesDefault);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const [hints, setHints] = useState<{ list: { en: string; ko?: string }[]; offline: boolean } | null>(null);
  const [hintLoading, setHintLoading] = useState(false);
  const [goalOpen, setGoalOpen] = useState(true);

  /** 힌트 요청 순번. 응답의 순번이 다르면 버린다 (iter-03 §4.3) */
  const hintSeq = useRef(0);
  const hintBusy = useRef(false);
  const ended = conv.status === "ended";
  const { turns } = conv;
  // 대화 맥락이 바뀌거나(새 발화·고치기) 끝나거나 화면을 나가면 힌트와 대기 중인 요청을 버린다
  useEffect(() => {
    const drop = () => {
      hintSeq.current++;
      hintBusy.current = false;
    };
    drop();
    setHints(null);
    setHintLoading(false);
    return drop;
  }, [turns, ended]);

  // 폰에서는 첫 발화 때 목표를 접는다 (다시 펼 수 있음)
  useEffect(() => {
    if (turns === 1 && layout === "phone") setGoalOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turns]);

  // 자동 스크롤: 자막 줄 수·배너(폰은 힌트도)가 바뀔 때만 ("자막 보기"는 스크롤하지 않음)
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const followEnd = useRef(false);
  const showTextSuggest = conv.clarificationStreak >= 2;
  useEffect(() => {
    followEnd.current = true; // 새 줄의 높이는 다음 레이아웃에서 정해진다 → onContentSizeChange 에서 한 번 더
    scroller.current?.scrollToEnd({ animated: true });
  }, [conv.lines.length, thinking, emptyMsg, showTextSuggest, sayThis, conv.error, layout === "phone" && hints, layout === "phone" && hintLoading]);
  // 태블릿: 힌트는 오른쪽 칸 맨 위 → 나타나면 맨 위로 올린다
  const rightScroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {
    if (hints || hintLoading) rightScroller.current?.scrollTo({ y: 0, animated: true });
  }, [hints, hintLoading]);
  const onContentSizeChange = () => {
    if (!followEnd.current) return;
    followEnd.current = false;
    scroller.current?.scrollToEnd({ animated: true });
  };

  if (!lesson) return <Screen><P>{ko.common.loading}</P></Screen>;
  const sc = lesson.scenario;

  const hint = async () => {
    if (hintBusy.current) return;
    hintBusy.current = true;
    const my = ++hintSeq.current;
    const st = useConversationSession.getState;
    st().useHint();
    setHintLoading(true);
    let next: typeof hints;
    try {
      const r = await s.api.hint({ lesson, level, koreanHelp: settings.koreanHelp, history: st().lines.map((l) => ({ speaker: l.speaker, text: l.text })) });
      next = { list: r.hints, offline: false };
    } catch {
      next = { list: unusedTargets(lesson, st().lines), offline: true };
    }
    if (my !== hintSeq.current) return; // 이전 맥락의 힌트
    hintBusy.current = false;
    setHintLoading(false);
    setHints(next);
  };

  const started = conv.lines.length > 0;
  const listening = conv.status === "listening";
  const busy = conv.status === "sending" || conv.status === "speaking" || listening;
  const dev = __DEV__ ? turnLatency.stats() : null;

  const lines = conv.lines.map((l, i) => {
    const hidden = l.speaker === "ai" && !aiSubs && !revealed.has(i);
    return (
      <View key={i} testID={`rp-line-${i}`} style={{ alignSelf: l.speaker === "ai" ? "flex-start" : "flex-end", maxWidth: "90%", backgroundColor: l.speaker === "ai" ? "#F1F3F8" : "#EAF0FF", borderRadius: 12, padding: 10 }}>
        <Text style={{ color: theme.sub, fontSize: 13 }}>{l.speaker === "ai" ? sc.aiRole.name : ko.roleplay.you}</Text>
        {hidden ? (
          <Button kind="secondary" testID={`rp-reveal-${i}`} label={ko.roleplay.subtitlesShow} onPress={() => { followEnd.current = false; setRevealed(new Set(revealed).add(i)); }} />
        ) : (
          <Text testID={`rp-text-${i}`} style={{ fontSize: 17 }}>{l.text}</Text>
        )}
      </View>
    );
  });

  const banners = (
    <View style={{ gap: 6 }}>
      {thinking && <P testID="rp-thinking">{ko.roleplay.thinking}</P>}
      {emptyMsg && <P testID="rp-empty" style={{ color: theme.retry }}>{ko.roleplay.sayAgain}</P>}
      {showTextSuggest && <P testID="rp-text-suggest" style={{ color: theme.almost }}>{ko.roleplay.clarifyText}</P>}
      {sayThis && level === "BEG" && <P testID="rp-saythis">{ko.roleplay.sayThis(sayThis)}</P>}
      {conv.status === "error" && conv.error && (
        <View testID={`rp-error-${conv.error.code}`} style={{ gap: 6, borderWidth: 1, borderColor: theme.retry, borderRadius: 10, padding: 10 }}>
          <P style={{ color: theme.retry }}>{conv.error.message}</P>
          {conv.error.retryable && <Button testID="rp-retry" label={ko.common.retry} onPress={loop.retry} />}
        </View>
      )}
    </View>
  );

  const hintList = hints && (
    <View testID="rp-hints" style={{ gap: 4, borderWidth: 1, borderColor: theme.border, borderRadius: 10, padding: 10 }}>
      {hints.offline && <P testID="rp-hint-offline" style={{ color: theme.sub }}>{ko.roleplay.hintOffline}</P>}
      {hints.list.map((h) => (
        <P key={h.en}>{`• ${h.en}${h.ko && settings.koreanHelp ? ` — ${h.ko}` : ""}`}</P>
      ))}
    </View>
  );

  const hintPanel = (
    <>
      {hintLoading && <P testID="rp-hint-loading" style={{ color: theme.sub }}>{ko.roleplay.hintLoading}</P>}
      {hintList}
    </>
  );

  const controls = !started ? (
    <View style={{ gap: 6 }}>
      <Button testID="rp-start" label={online ? ko.common.start : ko.roleplay.startNeedsNet} disabled={!online} onPress={loop.start} />
      {!online && <P testID="rp-offline">{ko.roleplay.startNeedsNet}</P>}
    </View>
  ) : ended ? null : loop.noTurns ? (
    <View testID="rp-noturns" style={{ gap: 8 }}>
      <P>{ko.roleplay.noTurns}</P>
      <Button testID="rp-noturns-continue" label={ko.roleplay.noTurnsContinue} onPress={loop.dismissNoTurns} />
      <Button kind="secondary" testID="rp-noturns-leave" label={ko.roleplay.noTurnsLeave} onPress={loop.leave} />
    </View>
  ) : (
    <View style={{ gap: 8 }}>
      {loop.canEdit && <Button kind="secondary" testID="rp-edit" label={ko.roleplay.edit} onPress={loop.edit} />}
      {(inputMode === "text" || editing) && (
        <View style={{ gap: 6 }}>
          <TextInput testID="rp-input" value={loop.draft} onChangeText={loop.setDraft} placeholder={ko.roleplay.placeholder} autoCapitalize="sentences" multiline={editing}
            onFocus={() => layout === "phone" && setGoalOpen(false)}
            style={{ borderWidth: 1, borderColor: theme.border, borderRadius: 10, padding: 12, minHeight: 48, fontSize: 16, ...(editing ? { maxHeight: 120 } : {}) }} />
          {loop.tooLong && <P testID="rp-too-long" style={{ color: theme.retry }}>{ko.roleplay.tooLong(MAX_USER_TEXT, loop.draft.trim().length)}</P>}
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Button testID="rp-send" label={ko.roleplay.send} disabled={busy || conv.status === "error" || loop.tooLong} onPress={loop.sendText} />
            {editing && <Button kind="secondary" testID="rp-edit-cancel" label={ko.common.cancel} onPress={loop.cancelEdit} />}
          </View>
        </View>
      )}
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        {inputMode === "voice" && !editing && (
          <Button testID="rp-mic" label={listening ? ko.roleplay.speakDone : ko.roleplay.speak} disabled={!listening && (busy || conv.status === "error")}
            onPress={listening ? loop.stopListening : loop.listen} />
        )}
        <Button kind="secondary" testID="rp-toggle-input" label={inputMode === "voice" ? ko.roleplay.keyboard : ko.roleplay.voice} disabled={listening}
          onPress={() => setInputMode(inputMode === "voice" ? "text" : "voice")} />
        <Button kind="secondary" testID="rp-hint" label={ko.roleplay.hint} onPress={hint} disabled={conv.status === "sending" || hintLoading} />
        <Button kind="secondary" testID="rp-subs" label={aiSubs ? ko.roleplay.subtitlesHide : ko.roleplay.subtitlesShow} onPress={() => setAiSubs(!aiSubs)} />
        <Button kind="secondary" testID="rp-end" label={ko.roleplay.end} onPress={() => loop.end("user_end")} />
      </View>
    </View>
  );

  const turn = <P testID="rp-turn">{ko.roleplay.turn(turns, sc.maxTurns)}</P>;
  const devLine = dev && dev.n > 0 ? <P testID="rp-dev-latency" style={{ color: theme.sub, fontSize: 12 }}>{`[dev] n=${dev.n} median=${dev.median}ms p90=${dev.p90}ms`}</P> : null;
  const modal = (
    <MicPermissionModal issue={!listening ? loop.micIssue : null} onClose={() => loop.setMicIssue(null)} onOpenSettings={s.openSettings}
      onTextFallback={() => { setInputMode("text"); loop.setMicIssue(null); }} />
  );

  const transcript = (extra: React.ReactNode) => (
    <ScrollView ref={scroller} testID="rp-transcript" style={{ flex: 1 }} contentContainerStyle={{ padding: 16, gap: 8 }} keyboardShouldPersistTaps="handled" onContentSizeChange={onContentSizeChange}>
      {lines}
      {extra}
    </ScrollView>
  );
  const bottom = (
    <SafeAreaView testID="rp-controls" edges={["bottom"]} style={{ maxHeight: "50%", borderTopWidth: 1, borderColor: theme.border }}>
      <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ padding: 12, gap: 8 }} keyboardShouldPersistTaps="handled">
        {controls}
        {devLine}
      </ScrollView>
    </SafeAreaView>
  );

  if (layout === "phone")
    return (
      <KeyboardSafe>
        <View style={{ paddingHorizontal: 16, paddingVertical: 8, gap: 4 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
            <Button kind="secondary" testID="rp-goal-toggle" label={`${ko.roleplay.goal} ${goalOpen ? "▲" : "▼"}`} onPress={() => setGoalOpen(!goalOpen)} />
            {turn}
          </View>
          {goalOpen && (
            <ScrollView style={{ flexGrow: 0, maxHeight: height * 0.3 }} keyboardShouldPersistTaps="handled">
              <P testID="rp-goal">{sc.userGoalKo}</P>
            </ScrollView>
          )}
        </View>
        {transcript(<>{banners}{hintPanel}</>)}
        {bottom}
        {modal}
      </KeyboardSafe>
    );
  const right = (
    <View style={{ flex: 1 }}>
      <ScrollView ref={rightScroller} testID="rp-side" style={{ flex: 1 }} contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
        {hintPanel}
        <H2>{ko.roleplay.goal}</H2>
        {sc.goalStepsKo.map((g, i) => <P key={i}>{`${i + 1}. ${g}`}</P>)}
        {turn}
      </ScrollView>
      {bottom}
    </View>
  );
  return (
    <KeyboardSafe>
      <TwoPane layout={layout} left={transcript(banners)} right={right} />
      {modal}
    </KeyboardSafe>
  );
}
