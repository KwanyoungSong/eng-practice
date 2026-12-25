// 학습 흐름의 자동 저장 (iter-03 ADR-021): 실패해도 학습을 막지 않고 마무리(S16)에서 한 번 알린다.
import { useLessonSession } from "../state/lessonSession";

/**
 * reject하지 않는다. 실패하면 undefined 를 돌려주고 레슨 세션에 표시한다.
 * 사용자가 직접 실행한 설정 변경·삭제와 데이터 읽기에는 쓰지 않는다.
 */
export async function autosave<T>(label: string, fn: () => Promise<T>): Promise<T | undefined> {
  try {
    return await fn();
  } catch {
    // 저장하려던 내용과 오류 객체(SQL 인자가 들어 있을 수 있음)는 남기지 않는다 (NFR-05)
    if (__DEV__) console.warn(`[autosave] 저장 실패: ${label}`);
    useLessonSession.getState().markSaveFailed();
    return undefined;
  }
}
