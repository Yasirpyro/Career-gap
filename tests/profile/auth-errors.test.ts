import { afterEach, describe, expect, it, vi } from "vitest";
import type { User } from "firebase/auth";
import { profileRequest } from "../../src/lib/auth/client";
import { authErrorMessage } from "../../src/lib/auth/errors";

afterEach(() => vi.unstubAllGlobals());

describe("Google sign-in recovery", () => {
  it("explains an unauthorized production domain", () => {
    expect(authErrorMessage({ code: "auth/unauthorized-domain" })).toContain("domain in Firebase");
  });
  it("distinguishes blocked popups from cancelled sign-in", () => {
    expect(authErrorMessage({ code: "auth/popup-blocked" })).toContain("Allow popups");
    expect(authErrorMessage({ code: "auth/popup-closed-by-user" })).toContain("closed before completion");
  });
  it("does not expose raw unknown errors", () => {
    expect(authErrorMessage(new Error("private detail"))).not.toContain("private detail");
  });
  it("returns a plain error when profile API responds with HTML instead of JSON", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response("<!DOCTYPE html><html>Error</html>", {
          status: 500,
          headers: { "Content-Type": "text/html" },
        }),
      ),
    );
    const user = { getIdToken: vi.fn().mockResolvedValue("token") } as unknown as User;
    await expect(profileRequest(user)).rejects.toThrow(
      "Your profile service is temporarily unavailable. Please retry.",
    );
  });
  it("returns a plain error when a 200 profile response is invalid JSON", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("{bad json", { status: 200 })),
    );
    const user = { getIdToken: vi.fn().mockResolvedValue("token") } as unknown as User;
    await expect(profileRequest(user)).rejects.toThrow(
      "Your profile service returned an unexpected response. Please retry.",
    );
  });
});
