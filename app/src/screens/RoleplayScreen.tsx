// S08 AI 역할극 — TASK-038 턴 루프 / TASK-039 텍스트·고치기·자막·힌트·태블릿 / TASK-040 오류 처리
// (REQ-008, 009, 010, 011, 018, 019, NFR-03, NFR-08)
import React, { useEffect, useRef, useState } from "react";
import { Text, TextInput, View } from "react-native";
import { ko } from "../i18n/ko";
import { useServices } from "../services/context";
import { useSettingsStore } from "../state/settingsStore";
import { useLessonSession } from "../state/lessonSession";
import { Line, useConversationSession } from "../state/conversationSession";
import type { EndReason, InputMode } from "../data/repos/conversation";
import { TutorApiError } from "../services/tutorApi";
import { routeForStep } from "../lib/lessonFlow";
import { turnLatency } from "../lib/latency";
import { basicTokens } from "../lib/compare/normalize";
import type { Lesson } from "../content/schema";
import { Button, H2, P, Screen, theme, TwoPane, useLayout } from "../components/ui";
import { MicPermissionModal, MicIssue, checkMic } from "../components/MicPermissionModal";
import { useLesson } from "../components/useLesson";

/** NFR-03: 3초 넘으면 "생각 중" (테스트에서 값을 줄일 수 있게 객체로 둔다) */
export const ROLEPLAY_TIMING = { thinkingMs: 3000 };

/** 힌트 오프라인 대체: 아직 사용자가 쓰지 않은 목표 표현 2개 (REQ-011, 019) */
export function unusedTargets(lesson: Lesson, lines: Line[]): { en: string; ko?: string }[] {
  const said = lines.filter((l) => l.speaker === "user").map((l) => basicTokens(l.text).join(" ")).join(" | ");
  return lesson.targetExpressions.filter((t) => !said.includes(basicTokens(t.en.replace(/…/g, "")).join(" "))).slice(0, 2);
}

export function RoleplayScreen({ lessonId }: { lessonId: string }) {
  const s = useServices();
  const layout = useLayout();
  const lesson = useLesson(lessonId);
  const settings = useSettingsStore((x) => x.settings);
  const level = settings.level ?? lesson?.level ?? "INT";
  const conv = useConversationSession();
  const setConversation = useLessonSession((x) => x.setConversation);
  const setStep = useLessonSession((x) => x.setStep);
  const conversationId = useLessonSession((x) => x.conversationId);

  const [online, setOnline] = useState(true);
  const [micIssue, setMicIssue] = useState<MicIssue | null>(null);
  const [inputMode, setInputMode] = useState<"voice" | "text">(settings.inputMode);
  const [aiSubs, setAiSubs] = useState(settings.subtitlesDefault);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const [recognized, setRecognized] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [thinking, setThinking] = useState(false);
  const [emptyMsg, setEmptyMsg] = useState(false);
  const [sayThis, setSayThis] = useState<string | null>(null);
  const [hints, setHints] = useState<{ list: { en: string; ko?: string }[]; offline: boolean } | null>(null);
  const [goalOpen, setGoalOpen] = useState(true);
  const cid = useRef<string | null>(null);
  const thinkTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const listenHandle = useRef<{ stop(): void } | null>(null);

  useEffect(() => {
    conv.reset();
    let alive = true;
    s.isOnline().then((o) => alive && setOnline(o));
    return () => {
      alive = false;
      clearTimeout(thinkTimer.current);
      listenHandle.current?.stop();
      s.tts.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!lesson) return <Screen><P>{ko.common.loading}</P></Screen>;
  const sc = lesson.scenario;
  const st = useConversationSession.getState;

  const save = (l: Line) => cid.current && s.repos.conversations.addUtterance(cid.current, { speaker: l.speaker, text: l.text, inputMode: l.inputMode, sttRaw: l.sttRaw });

  const speakAi = (text: string, after: () => void) => {
    st().transition("speaking");
    turnLatency.ttsStart();
    s.tts.speak(text, { rate: 1.0, voiceId: settings.ttsVoiceId, onDone: after });
  };

  const end = async (reason: EndReason) => {
    listenHandle.current?.stop();
    s.tts.stop();
    st().transition("ended");
    if (cid.current) await s.repos.conversations.end(cid.current, reason, st().turns, st().hintsUsed);
    setStep("feedback");
    s.nav.push(routeForStep(lessonId, "feedback"));
  };

  const start = async () => {
    if (!online) return;
    if (settings.inputMode === "voice") {
      const issue = await checkMic(s.stt, s.isOnline);
      if (issue) setMicIssue(issue);
    }
    cid.current = await s.repos.conversations.start(lessonId, level);
    setConversation(cid.current);
    const opening: Line = { speaker: "ai", text: sc.openingLine };
    st().addLine(opening);
    await save(opening);
    speakAi(sc.openingLine, () => st().transition("idle"));
  };

  const requestTurn = async (userText: string) => {
    const history = st().lines.slice(0, -1).map((l) => ({ speaker: l.speaker, text: l.text }));
    const turnIndex = st().turns;
    clearTimeout(thinkTimer.current);
    setThinking(false);
    thinkTimer.current = setTimeout(() => setThinking(true), ROLEPLAY_TIMING.thinkingMs);
    try {
      const r = await s.api.turn({ lesson, level, history, userText, turnIndex });
      clearTimeout(thinkTimer.current);
      setThinking(false);
      st().setPending(null);
      st().noteClarification(r.clarification);
      setSayThis(r.sayThis);
      const ai: Line = { speaker: "ai", text: r.reply };
      st().addLine(ai);
      await save(ai);
      const last = r.shouldEnd || turnIndex >= sc.maxTurns;
      speakAi(r.reply, () => {
        if (last) void end(turnIndex >= sc.maxTurns ? "max_turns" : "ai_end");
        else st().transition("idle");
      });
    } catch (e) {
      clearTimeout(thinkTimer.current);
      setThinking(false);
      const code = e instanceof TutorApiError ? e.code : "INTERNAL";
      if (code === "PAYLOAD_TOO_LARGE") return void end("error");
      st().fail({ code, message: ko.errors[code] ?? ko.errors.INTERNAL, retryable: e instanceof TutorApiError ? e.retryable : true });
    }
  };

  const send = async (text: string, mode: InputMode, sttRaw: string | null = null) => {
    const t = text.trim();
    if (!t || !st().transition("sending")) return;
    turnLatency.speechEnd();
    setRecognized(null);
    setEditing(false);
    setDraft("");
    setEmptyMsg(false);
    setHints(null);
    const u: Line = { speaker: "user", text: t, inputMode: mode, sttRaw };
    st().addLine(u);
    st().setPending(u);
    await save(u);
    await requestTurn(t);
  };

  const retry = async () => {
    const p = st().pending;
    if (!p || !st().transition("sending")) return;
    await requestTurn(p.text);
  };

  const listen = () => {
    if (micIssue) return setMicIssue(micIssue);
    if (!st().transition("listening")) return;
    setEmptyMsg(false);
    setRecognized(null);
    listenHandle.current = s.stt.listen({
      onFinal: (text) => {
        st().transition("idle");
        if (!text) {
          setEmptyMsg(true); // 빈 인식은 전송하지 않음
          st().noteClarification(true);
          return;
        }
        setRecognized(text);
      },
      onError: (code) => {
        st().transition("idle");
        if (code === "PERMISSION_DENIED" || code === "NOT_SUPPORTED") setMicIssue(code);
        else if (code === "NETWORK") setMicIssue("OFFLINE_REMOTE");
        else setEmptyMsg(true);
      },
    });
  };

  const hint = async () => {
    st().useHint();
    try {
      const r = await s.api.hint({ lesson, level, koreanHelp: settings.koreanHelp, history: st().lines.map((l) => ({ speaker: l.speaker, text: l.text })) });
      setHints({ list: r.hints, offline: false });
    } catch {
      setHints({ list: unusedTargets(lesson, st().lines), offline: true });
    }
  };

  const started = conv.lines.length > 0;
  const busy = conv.status === "sending" || conv.status === "speaking" || conv.status === "listening";
  const showTextSuggest = conv.clarificationStreak >= 2;
  const dev = __DEV__ ? turnLatency.stats() : null;

  const goal = (
    <View style={{ gap: 4 }}>
      <Button kind="secondary" label={`${ko.roleplay.goal} ${goalOpen ? "▲" : "▼"}`} onPress={() => setGoalOpen(!goalOpen)} />
      {goalOpen && <P testID="rp-goal">{sc.userGoalKo}</P>}
      <P testID="rp-turn">{ko.roleplay.turn(conv.turns, sc.maxTurns)}</P>
    </View>
  );

  const transcript = (
    <View style={{ gap: 8 }}>
      {conv.lines.map((l, i) => {
        const hidden = l.speaker === "ai" && !aiSubs && !revealed.has(i);
        return (
          <View key={i} testID={`rp-line-${i}`} style={{ alignSelf: l.speaker === "ai" ? "flex-start" : "flex-end", maxWidth: "90%", backgroundColor: l.speaker === "ai" ? "#F1F3F8" : "#EAF0FF", borderRadius: 12, padding: 10 }}>
            <Text style={{ color: theme.sub, fontSize: 13 }}>{l.speaker === "ai" ? sc.aiRole.name : ko.roleplay.you}</Text>
            {hidden ? (
              <Button kind="secondary" testID={`rp-reveal-${i}`} label={ko.roleplay.subtitlesShow} onPress={() => setRevealed(new Set(revealed).add(i))} />
            ) : (
              <Text testID={`rp-text-${i}`} style={{ fontSize: 17 }}>{l.text}</Text>
            )}
          </View>
        );
      })}
    </View>
  );

  const banners = (
    <View style={{ gap: 6 }}>
      {thinking && <P testID="rp-thinking">{ko.roleplay.thinking}</P>}
      {emptyMsg && <P testID="rp-empty" style={{ color: theme.retry }}>{ko.roleplay.sayAgain}</P>}
      {showTextSuggest && <P testID="rp-text-suggest" style={{ color: theme.almost }}>{ko.roleplay.clarifyText}</P>}
      {sayThis && level === "BEG" && <P testID="rp-saythis">{ko.roleplay.sayThis(sayThis)}</P>}
      {conv.status === "error" && conv.error && (
        <View testID={`rp-error-${conv.error.code}`} style={{ gap: 6, borderWidth: 1, borderColor: theme.retry, borderRadius: 10, padding: 10 }}>
          <P style={{ color: theme.retry }}>{conv.error.message}</P>
          {conv.error.retryable && <Button testID="rp-retry" label={ko.common.retry} onPress={retry} />}
        </View>
      )}
    </View>
  );

  const hintPanel = hints && (
    <View testID="rp-hints" style={{ gap: 4, borderWidth: 1, borderColor: theme.border, borderRadius: 10, padding: 10 }}>
      {hints.offline && <P testID="rp-hint-offline" style={{ color: theme.sub }}>{ko.roleplay.hintOffline}</P>}
      {hints.list.map((h) => (
        <P key={h.en}>{`• ${h.en}${h.ko && settings.koreanHelp ? ` — ${h.ko}` : ""}`}</P>
      ))}
    </View>
  );

  const controls = !started ? (
    <View style={{ gap: 6 }}>
      <Button testID="rp-start" label={online ? ko.common.start : ko.roleplay.startNeedsNet} disabled={!online} onPress={start} />
      {!online && <P testID="rp-offline">{ko.roleplay.startNeedsNet}</P>}
    </View>
  ) : conv.status === "ended" ? null : (
    <View style={{ gap: 8 }}>
      {recognized !== null && !editing && (
        <View style={{ gap: 6 }}>
          <P testID="rp-recognized">{recognized}</P>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Button testID="rp-send-recognized" label={ko.roleplay.send} onPress={() => send(recognized, "voice", recognized)} />
            <Button kind="secondary" testID="rp-edit" label={ko.roleplay.edit} onPress={() => { setDraft(recognized); setEditing(true); }} />
          </View>
        </View>
      )}
      {(inputMode === "text" || editing) && (
        <View style={{ gap: 6 }}>
          <TextInput testID="rp-input" value={draft} onChangeText={setDraft} placeholder={ko.roleplay.placeholder} autoCapitalize="sentences" maxLength={500}
            style={{ borderWidth: 1, borderColor: theme.border, borderRadius: 10, padding: 12, minHeight: 48, fontSize: 16 }} />
          <Button testID="rp-send" label={ko.roleplay.send} disabled={busy || conv.status === "error"}
            onPress={() => (editing ? send(draft, "edited", recognized) : send(draft, "text"))} />
        </View>
      )}
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        {inputMode === "voice" && !editing && (
          <Button testID="rp-mic" label={conv.status === "listening" ? ko.roleplay.listening : ko.roleplay.speak} disabled={busy || conv.status === "error"} onPress={listen} />
        )}
        <Button kind="secondary" testID="rp-toggle-input" label={inputMode === "voice" ? ko.roleplay.keyboard : ko.roleplay.voice} onPress={() => setInputMode(inputMode === "voice" ? "text" : "voice")} />
        <Button kind="secondary" testID="rp-hint" label={ko.roleplay.hint} onPress={hint} disabled={conv.status === "sending"} />
        <Button kind="secondary" testID="rp-subs" label={aiSubs ? ko.roleplay.subtitlesHide : ko.roleplay.subtitlesShow} onPress={() => setAiSubs(!aiSubs)} />
        <Button kind="secondary" testID="rp-end" label={ko.roleplay.end} onPress={() => end("user_end")} />
      </View>
    </View>
  );

  const devLine = dev && dev.n > 0 ? <P testID="rp-dev-latency" style={{ color: theme.sub, fontSize: 12 }}>{`[dev] n=${dev.n} median=${dev.median}ms p90=${dev.p90}ms`}</P> : null;
  const modal = (
    <MicPermissionModal issue={micIssue && conv.status !== "listening" ? micIssue : null} onClose={() => setMicIssue(null)} onOpenSettings={s.openSettings}
      onTextFallback={() => { setInputMode("text"); setMicIssue(null); }} />
  );

  if (layout === "phone")
    return (
      <Screen>
        {goal}
        {transcript}
        {banners}
        {hintPanel}
        {controls}
        {devLine}
        {modal}
      </Screen>
    );
  const right = (
    <Screen>
      <H2>{ko.roleplay.goal}</H2>
      {sc.goalStepsKo.map((g, i) => <P key={i}>{`${i + 1}. ${g}`}</P>)}
      <P testID="rp-turn">{ko.roleplay.turn(conv.turns, sc.maxTurns)}</P>
      {banners}
      {hintPanel}
      {controls}
      {devLine}
    </Screen>
  );
  return (
    <>
      <TwoPane layout={layout} left={<Screen>{transcript}</Screen>} right={right} />
      {modal}
    </>
  );
}
