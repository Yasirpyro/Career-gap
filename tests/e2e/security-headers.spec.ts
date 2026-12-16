import { expect, test } from "@playwright/test";

test("protects pages from framing and keeps profile responses private", async ({
  request,
}) => {
  const page = await request.get("/");
  expect(page.ok()).toBe(true);
  expect(page.headers()["x-content-type-options"]).toBe("nosniff");
  expect(page.headers()["x-frame-options"]).toBe("DENY");
  expect(page.headers()["content-security-policy"]).toContain(
    "frame-ancestors 'none'",
  );
  expect(page.headers()["x-powered-by"]).toBeUndefined();

  const profile = await request.get("/api/profile");
  expect(profile.status()).toBe(401);
  expect(profile.headers()["cache-control"]).toContain("no-store");
  expect(profile.headers()["x-content-type-options"]).toBe("nosniff");
  expect(await profile.json()).toEqual({
    message: "Sign in to access your skill profile.",
  });
});
