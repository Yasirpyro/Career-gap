import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getApp: vi.fn(),
  getApps: vi.fn(),
  initializeApp: vi.fn(),
  getAuth: vi.fn(),
  getRedirectResult: vi.fn(),
  signInWithPopup: vi.fn(),
  signInWithRedirect: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock("firebase/app", () => ({
  getApp: mocks.getApp,
  getApps: mocks.getApps,
  initializeApp: mocks.initializeApp,
}));
vi.mock("firebase/auth", () => ({
  connectAuthEmulator: vi.fn(),
  getAuth: mocks.getAuth,
  getRedirectResult: mocks.getRedirectResult,
  GoogleAuthProvider: class GoogleAuthProvider {},
  signInWithPopup: mocks.signInWithPopup,
  signInWithRedirect: mocks.signInWithRedirect,
  signOut: mocks.signOut,
}));
import {
  GOOGLE_SIGN_IN_COMPLETED_EVENT,
  completeRedirectSignIn,
  googleSignIn,
} from "../../src/lib/auth/client";

const user = { uid: "account-a" };

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_FIREBASE_API_KEY", "test-key");
  vi.stubEnv("NEXT_PUBLIC_FIREBASE_PROJECT_ID", "test-project");
  vi.stubGlobal("window", { dispatchEvent: vi.fn() });
  mocks.getApps.mockReturnValue([{ name: "test" }]);
  mocks.getApp.mockReturnValue({});
  mocks.getAuth.mockReturnValue({});
  mocks.signInWithPopup.mockReset();
  mocks.getRedirectResult.mockReset();
});

afterEach(() => vi.unstubAllGlobals());

describe("Google sign-in completion event", () => {
  it("announces only successful popup sign-in", async () => {
    const result = { user };
    mocks.signInWithPopup.mockResolvedValue(result);
    await googleSignIn();

    expect(window.dispatchEvent).toHaveBeenCalledOnce();
    const event = vi.mocked(window.dispatchEvent).mock.calls[0][0];
    expect(event.type).toBe(GOOGLE_SIGN_IN_COMPLETED_EVENT);
    expect(event.cancelable).toBe(true);
    expect(event).toBeInstanceOf(CustomEvent);
    if (event instanceof CustomEvent)
      expect(event.detail.user).toBe(user);

    vi.mocked(window.dispatchEvent).mockClear();
    mocks.signInWithPopup.mockRejectedValue(
      Object.assign(new Error("cancelled"), { code: "auth/popup-closed-by-user" }),
    );
    await expect(googleSignIn()).rejects.toThrow("cancelled");
    expect(window.dispatchEvent).not.toHaveBeenCalled();
  });

  it("announces a redirect result once to all auth listeners", async () => {
    mocks.getRedirectResult.mockResolvedValue({ user });
    const first = completeRedirectSignIn();
    const second = completeRedirectSignIn();
    await Promise.all([first, second]);

    expect(mocks.getRedirectResult).toHaveBeenCalledOnce();
    expect(window.dispatchEvent).toHaveBeenCalledOnce();
  });
});
