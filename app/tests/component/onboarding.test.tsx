// TASK-032 S01·S15·첫 실행 리다이렉트
import React from "react";
import { fireEvent, screen } from "@testing-library/react-native";
import { OnboardingScreen, needsOnboarding } from "../../src/screens/OnboardingScreen";
import { checkMic, MicPermissionModal } from "../../src/components/MicPermissionModal";
import { makeServices, renderWith, resetStores } from "../helpers/services";
import { render } from "@testing-library/react-native";

beforeEach(resetStores);

describe("S01 onboarding", () => {
  it("안내 문구 3요소(+원격 인식) 표시 후에만 권한 요청", async () => {
    const m = await makeServices();
    await renderWith(<OnboardingScreen />, m.s);
    for (const id of ["notice-recording", "notice-text-only", "notice-free-ai", "notice-remote-stt"]) expect(screen.getByTestId(id)).toBeTruthy();
    expect(m.stt.requested).toBe(0);
    await fireEvent.press(screen.getByTestId("onboarding-confirm"));
    expect(m.stt.requested).toBe(1);
    expect((await m.s.repos.settings.getAll()).privacyNoticeVersion).toBe("1");
    await fireEvent.press(screen.getByText("레벨 진단 (6문항)"));
    expect(m.nav.push).toHaveBeenCalledWith("/diagnosis");
    await fireEvent.press(screen.getByText("건너뛰고 직접 고르기"));
    expect(m.nav.push).toHaveBeenCalledWith("/level");
  });
  it("권한 거부 → S15 표시, 설정 열기", async () => {
    const m = await makeServices();
    m.stt.perm = "denied";
    await renderWith(<OnboardingScreen />, m.s);
    await fireEvent.press(screen.getByTestId("onboarding-confirm"));
    expect(screen.getByTestId("mic-modal-PERMISSION_DENIED")).toBeTruthy();
    await fireEvent.press(screen.getByText("설정 열기"));
    expect(m.s.openSettings).toHaveBeenCalled();
  });
  it("첫 실행 게이트", () => {
    expect(needsOnboarding({ onboarded: false, level: null })).toBe(true);
    expect(needsOnboarding({ onboarded: true, level: null })).toBe(true);
    expect(needsOnboarding({ onboarded: true, level: "INT" })).toBe(false);
  });
});

describe("S15 / checkMic", () => {
  it("원인별 모달, 텍스트로 계속", async () => {
    const onText = jest.fn();
    await render(<MicPermissionModal issue="NOT_SUPPORTED" onClose={jest.fn()} onOpenSettings={jest.fn()} onTextFallback={onText} />);
    expect(screen.getByText("이 기기에서는 음성 인식을 쓸 수 없어요")).toBeTruthy();
    expect(screen.queryByText("설정 열기")).toBeNull();
    await fireEvent.press(screen.getByText("텍스트로 계속"));
    expect(onText).toHaveBeenCalled();
  });
  it("checkMic: 거부/미지원/오프라인+원격/정상", async () => {
    const m = await makeServices();
    expect(await checkMic(m.stt, async () => true)).toBeNull();
    m.stt.perm = "blocked";
    expect(await checkMic(m.stt, async () => true)).toBe("PERMISSION_DENIED");
    m.stt.perm = "granted";
    m.stt.caps = { available: false, onDevice: false, persist: false };
    expect(await checkMic(m.stt, async () => true)).toBe("NOT_SUPPORTED");
    m.stt.caps = { available: true, onDevice: false, persist: false };
    expect(await checkMic(m.stt, async () => false)).toBe("OFFLINE_REMOTE");
    expect(await checkMic(m.stt, async () => true)).toBeNull();
  });
});
