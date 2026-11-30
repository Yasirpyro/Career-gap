import { describe, expect, it } from "vitest";
import { authErrorMessage } from "../../src/lib/auth/errors";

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
});
