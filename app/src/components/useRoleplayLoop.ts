// 역할극 턴 루프 (iter-02 30-design §8.2, ADR-011): 자동 전송·고치기 창·오류/재시도·지연 계측.
// iter-03: 발화 0개 종료(ADR-019), 긴 발화는 고치기 창으로(ADR-017), 저장 실패는 대화를 막지 않음(ADR-021).
// iter-05: 대화 간격은 "말할 준비가 된 뒤"에 센다(ADR-035), 재시도 표시, 시간은 모두 Clock 으로(ADR-040).
// 화면(RoleplayScreen)은 레이아웃과 표시만 맡고, 대화 상태는 conversationSession 에 있다.
import { useEffect, useRef, useState } from "react";
import { ko } from "../i18n/ko";
import { autosave } from "../services/autosave";
import { useServices } from "../services/context";
import { useSettingsStore } from "../state/settingsStore";
import { useLessonSession } from "../state/lessonSession";
import { Line, useConversationSession } from "../state/conversationSession";
import type { EndReason } from "../data/repos/conversation";
import { MAX_USER_TEXT, TutorApiError } from "../services/tutorApi";
import { ListenHandle, VOICE_END_SILENCE_MS } from "../services/speech";
import { routeForStep } from "../lib/lessonFlow";
import { turnLatency } from "../lib/latency";
import type { Lesson, Level } from "../content/schema";
import { checkMic, MicIssue, tryCheckMic } from "./MicPermissionModal";
import { useOnline } from "./useOnline";

/** thinkingMs: NFR-03 "생각 중" / editHoldMs: 고치기 창 [가정]. 테스트에서 바꿀 수 있는 객체. 대화 간격은 settings.turnGapMs */
export const ROLEPLAY_TIMING = { thinkingMs: 3000, editHoldMs: 1500 };

export interface RoleplayLoop {
  online: boolean;
  thinking: boolean;
  /** "다시 시도"를 누른 뒤 결과를 기다리는 중 */
  retrying: boolean;
  /** 연속으로 실패한 재시도 횟수 */
  retryFailures: number;
  emptyMsg: boolean;
  sayThis: string | null;
  micIssue: MicIssue | null;
  setMicIssue(i: MicIssue | null): void;
  /** 마이크에 문제가 있었음 → 누르면 다시 확인한다 (iter-04 ADR-027 방식) */
  micBlocked: boolean;
  /** 다시 확인하는 중 */
  micChecking: boolean;
  /** "다 말했어요"를 누르고 인식 결과를 기다리는 중 */
  stopping: boolean;
  /** 음성 발화가 아직 확정되지 않음 → "고치기" 표시 */
  canEdit: boolean;
  editing: boolean;
  draft: string;
  setDraft(t: string): void;
  /** draft 가 발화 상한을 넘음 → 보낼 수 없음 */
  tooLong: boolean;
  /** 발화 0개로 끝내려 함 → 계속하기/나가기 안내 */
  noTurns: boolean;
  dismissNoTurns(): void;
  /** 피드백 없이 마무리(S16)로 */
  leave(): void;
  start(): Promise<void>;
  listen(): Promise<void>;
  /** "다 말했어요" */
  stopListening(): void;
  /** 텍스트 모드 또는 고친 문장 */
  sendText(): void;
  edit(): void;
  /** 고치던 발화를 버리고 idle (다시 말하기) */
  cancelEdit(): void;
  retry(): void;
  end(reason: EndReason): Promise<void>;
}

const st = useConversationSession.getState;

export function useRoleplayLoop(lesson: Lesson | undefined, level: Level): RoleplayLoop {
  const s = useServices();
  const online = useOnline();
  const [thinking, setThinking] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [retryFailures, setRetryFailures] = useState(0);
  const [emptyMsg, setEmptyMsg] = useState(false);
  const [sayThis, setSayThis] = useState<string | null>(null);
  const [micIssue, setMicIssue] = useState<MicIssue | null>(null);
  const [micBlocked, setMicBlocked] = useState(false);
  const [micChecking, setMicChecking] = useState(false);
  const [stopping, setStopping] = useState(false);
  const [canEdit, setCanEdit] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [noTurns, setNoTurns] = useState(false);
  const tooLong = draft.trim().length > MAX_USER_TEXT;

  const cid = useRef<string | null>(null);
  const starting = useRef(false);
  /** 요청 순번. 응답의 순번이 다르면 버린다 (고치기·끝내기·이탈도 늘린다) */
  const seq = useRef(0);
  /** 아직 DB에 저장하지 않은 사용자 발화 (확정 전) */
  const unsaved = useRef<Line | null>(null);
  /** 고치는 중인 발화의 처음 인식 문장 */
  const sttRaw = useRef<string | null>(null);
  const handle = useRef<ListenHandle | null>(null);
  /** 타이머 취소 함수. waitTimer 는 고치기 창과 대화 간격이 차례로 쓴다 */
  const thinkTimer = useRef<(() => void) | undefined>(undefined);
  const waitTimer = useRef<(() => void) | undefined>(undefined);
  /** 저장 순서 보장 (utterance.seq) */
  const saves = useRef<Promise<unknown>>(Promise.resolve());

  /** 진행 중인 요청을 무효로 만든다 */
  const invalidate = () => {
    seq.current++;
    thinkTimer.current?.();
    waitTimer.current?.();
    turnLatency.cancel();
  };
  /** ms 뒤에 이행. invalidate()로 취소하면 이행되지 않는다 */
  const pause = (ms: number) => new Promise<void>((r) => (waitTimer.current = s.clock.after(ms, r)));

  const reportMic = (issue: MicIssue) => {
    setMicBlocked(true);
    setMicIssue(issue);
  };

  useEffect(() => {
    st().reset();
    turnLatency.useClock(() => s.clock.now());
    return () => {
      invalidate();
      handle.current?.cancel();
      s.tts.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** 실패해도 reject하지 않는다 (autosave). 대화 기록을 만들지 못했으면(cid 없음) 저장하지 않는다 */
  const save = (l: Line): Promise<unknown> => {
    const id = cid.current;
    if (!id) return Promise.resolve();
    const p = saves.current.then(() =>
      autosave("utterance", () => s.repos.conversations.addUtterance(id, { speaker: l.speaker, text: l.text, inputMode: l.inputMode, sttRaw: l.sttRaw })),
    );
    saves.current = p;
    return p;
  };
  const saveUnsaved = async () => {
    const u = unsaved.current;
    unsaved.current = null;
    if (u) await save(u);
  };

  const speakAi = (text: string, after: () => void) => {
    st().transition("speaking");
    s.tts.speak(text, {
      rate: useLessonSession.getState().rate, // 호출 시점의 레슨 속도 (REQ-002, 007)
      voiceId: useSettingsStore.getState().settings.ttsVoiceId,
      onStart: () => turnLatency.ttsStart(),
      onDone: after,
    });
  };

  /** 진행 중인 요청·듣기·재생을 모두 멈춘다 */
  const halt = () => {
    invalidate();
    setThinking(false);
    setRetrying(false);
    setCanEdit(false);
    setMicChecking(false);
    setStopping(false);
    handle.current?.cancel();
    s.tts.stop();
  };

  const end = async (reason: EndReason) => {
    if (!lesson || st().status === "ended") return;
    if (st().turns === 0) {
      // 한마디도 하지 않은 대화는 피드백할 것이 없다: 끝내지 않고 묻는다 (고치던 문장은 그대로 둔다)
      halt();
      st().transition("idle");
      setNoTurns(true);
      return;
    }
    if (!st().transition("ended")) return;
    halt();
    setEditing(false);
    await saveUnsaved(); // 전송 중에 끝내도 이미 한 말은 남긴다
    await saves.current;
    const id = cid.current;
    if (id) await autosave("conversation end", () => s.repos.conversations.end(id, reason, st().turns, st().hintsUsed));
    useLessonSession.getState().setStep("feedback");
    s.nav.push(routeForStep(lesson.id, "feedback"));
  };

  /** conversations.end()를 부르지 않는다 → 발화 없는 대화는 최근 기록에 나오지 않는다 */
  const leave = () => {
    if (!lesson || !st().transition("ended")) return;
    halt();
    setNoTurns(false);
    setEditing(false);
    useLessonSession.getState().setStep("wrapup");
    s.nav.push(routeForStep(lesson.id, "wrapup"));
  };

  const start = async () => {
    if (!lesson || !online || starting.current) return;
    starting.current = true;
    const my = ++seq.current;
    if (useSettingsStore.getState().settings.inputMode === "voice") {
      const issue = await checkMic(s.stt, s.isOnline).catch(() => null); // 확인하지 못하면 말하기를 누를 때 드러난다
      if (my !== seq.current) return;
      if (issue) reportMic(issue);
    }
    // 실패하면 기록 없이 대화만 진행한다
    const id = (await autosave("conversation start", () => s.repos.conversations.start(lesson.id, level))) ?? null;
    if (my !== seq.current) return;
    cid.current = id;
    useLessonSession.getState().setConversation(id);
    const opening: Line = { speaker: "ai", text: lesson.scenario.openingLine };
    st().addLine(opening);
    await save(opening);
    if (my !== seq.current) return;
    speakAi(opening.text, () => st().transition("idle"));
  };

  /**
   * 마지막 줄(사용자 발화)을 보낸다. AI가 말하기까지 (iter-05 §4.5):
   * 응답 도착과 고치기 창(holdMs) 중 늦은 쪽 = 준비 → 대화 간격 → 자막·저장·재생을 함께.
   */
  const requestTurn = async (userText: string, holdMs: number, isRetry = false) => {
    if (!lesson) return;
    const my = ++seq.current;
    const history = st().lines.slice(0, -1).map((l) => ({ speaker: l.speaker, text: l.text }));
    const turnIndex = st().turns;
    const hold = holdMs > 0 ? pause(holdMs) : null;
    thinkTimer.current?.();
    setThinking(false);
    setRetrying(isRetry);
    thinkTimer.current = s.clock.after(ROLEPLAY_TIMING.thinkingMs, () => setThinking(true)); // AI가 말하기 시작할 때까지 유지
    try {
      const r = await s.api.turn({ lesson, level, history, userText, turnIndex });
      if (my !== seq.current) return;
      if (hold) {
        await hold;
        if (my !== seq.current) return;
      }
      // 준비됨: 이 아래부터 고칠 수 없다
      setCanEdit(false);
      const gap = useSettingsStore.getState().settings.turnGapMs;
      if (gap > 0) {
        turnLatency.exclude(gap);
        await pause(gap);
        if (my !== seq.current) return; // 간격 중에 끝내거나 나감: 들려주지 않은 응답은 어디에도 남기지 않는다
      }
      thinkTimer.current?.();
      setThinking(false);
      setRetrying(false);
      setRetryFailures(0);
      st().setPending(null);
      st().noteClarification(r.clarification);
      setSayThis(r.sayThis);
      const ai: Line = { speaker: "ai", text: r.reply };
      st().addLine(ai);
      void saveUnsaved();
      void save(ai); // 저장은 순서대로 이어지고 end()가 기다린다
      const max = lesson.scenario.maxTurns;
      speakAi(r.reply, () => {
        if (r.shouldEnd || turnIndex >= max) void end(turnIndex >= max ? "max_turns" : "ai_end");
        else st().transition("idle");
      });
    } catch (e) {
      if (my !== seq.current) return;
      invalidate();
      setThinking(false);
      setRetrying(false);
      setCanEdit(false);
      const code = e instanceof TutorApiError ? e.code : "INTERNAL";
      if (code === "PAYLOAD_TOO_LARGE") return void end("error");
      if (isRetry) setRetryFailures((n) => n + 1);
      st().fail({ code, message: ko.errors[code] ?? ko.errors.INTERNAL, retryable: e instanceof TutorApiError ? e.retryable : true });
      await saveUnsaved(); // 재시도해도 다시 저장하지 않는다
    }
  };

  const send = async (line: Line) => {
    if (!line.text || !st().transition("sending")) return;
    const voice = line.inputMode === "voice";
    if (!voice) turnLatency.cancel(); // 텍스트·고친 문장은 재지 않는다
    sttRaw.current = null;
    setEditing(false);
    setDraft("");
    setEmptyMsg(false);
    setRetryFailures(0);
    st().addLine(line);
    st().setPending(line);
    unsaved.current = line;
    setCanEdit(voice);
    await requestTurn(line.text, voice ? ROLEPLAY_TIMING.editHoldMs : 0);
  };

  const listen = async () => {
    if (micIssue || editing || micChecking || st().status !== "idle") return;
    if (micBlocked) {
      // 문제가 있었으면 누를 때마다 다시 확인한다 (그 사이 권한이나 연결이 바뀔 수 있음)
      const my = seq.current;
      setMicChecking(true);
      const issue = await tryCheckMic(s.stt, s.isOnline);
      if (my !== seq.current) return; // 확인 중에 끝내거나 나감
      setMicChecking(false);
      if (issue) return reportMic(issue);
      setMicBlocked(false);
    }
    if (!st().transition("listening")) return;
    setEmptyMsg(false);
    setStopping(false);
    turnLatency.cancel();
    handle.current = s.stt.listen(
      {
        onFinal: (raw) => {
          const text = raw.trim();
          if (!text) {
            turnLatency.cancel();
            st().transition("idle");
            setEmptyMsg(true); // 빈 인식은 전송하지 않음
            st().noteClarification(true);
            return;
          }
          if (text.length > MAX_USER_TEXT) {
            // 말한 내용을 잘라 버리지 않고 줄여서 보내게 한다
            turnLatency.cancel();
            st().transition("idle");
            sttRaw.current = text;
            setDraft(text);
            setEditing(true);
            return;
          }
          if (!turnLatency.pending) turnLatency.speechEnd(); // 자동 종료: 결과를 받은 시각
          void send({ speaker: "user", text, inputMode: "voice", sttRaw: text });
        },
        onError: (code) => {
          turnLatency.cancel();
          st().transition("idle");
          if (code === "PERMISSION_DENIED" || code === "NOT_SUPPORTED") reportMic(code);
          else if (code === "NETWORK") reportMic("OFFLINE_REMOTE");
          else setEmptyMsg(true);
        },
      },
      { endSilenceMs: VOICE_END_SILENCE_MS },
    );
  };

  const stopListening = () => {
    if (st().status !== "listening") return;
    if (!turnLatency.pending) turnLatency.speechEnd(); // 버튼으로 끝낸 시각 (두 번 눌러도 처음 시각)
    setStopping(true);
    handle.current?.stop();
  };

  const edit = () => {
    const line = unsaved.current;
    if (!canEdit || !line || !st().transition("idle")) return;
    invalidate();
    setThinking(false);
    setRetryFailures(0);
    setCanEdit(false);
    st().revokeLastUser();
    unsaved.current = null;
    sttRaw.current = line.sttRaw ?? line.text;
    setDraft(line.text);
    setEditing(true);
  };
  const cancelEdit = () => {
    sttRaw.current = null;
    setDraft("");
    setEditing(false);
  };

  const sendText = () => {
    if (tooLong) return;
    void send({ speaker: "user", text: draft.trim(), inputMode: editing ? "edited" : "text", sttRaw: editing ? sttRaw.current : null });
  };

  const retry = () => {
    const p = st().pending;
    if (p && st().transition("sending")) void requestTurn(p.text, 0, true);
  };

  return {
    online, thinking, retrying, retryFailures, emptyMsg, sayThis, micIssue, setMicIssue, micBlocked, micChecking, stopping, canEdit, editing, draft, setDraft, tooLong,
    noTurns, dismissNoTurns: () => setNoTurns(false), leave, start, listen, stopListening, sendText, edit, cancelEdit, retry, end,
  };
}
