import { expect, test } from "@playwright/test";

test("uses one distinct profile shortcut and the shared brand icon", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(
    page
      .getByRole("navigation", { name: "Main navigation" })
      .getByRole("link", { name: "Skill profile" }),
  ).toBeVisible();
  const rail = page.locator('aside[aria-label="Quick navigation"]');
  await expect(rail.locator('a[aria-label="Skill profile"]')).toHaveCount(
    1,
  );
  if (page.viewportSize()!.width >= 768) {
    const profile = await rail
      .getByRole("link", { name: "Skill profile" })
      .boundingBox();
    const reports = await rail
      .getByRole("link", { name: "Saved reports" })
      .boundingBox();
    expect(profile!.y).toBeGreaterThan(reports!.y + reports!.height + 30);
  }
  await expect(
    page.getByRole("link", { name: "CareerGap home" }).locator("svg"),
  ).toHaveCount(1);
  const icon = await page.request.get("/icon.svg");
  expect(icon.ok()).toBe(true);
  expect(await icon.text()).toContain('viewBox="0 0 44 44"');
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: `docs/design/screenshots/brand-${page.viewportSize()!.width}.png`,
    fullPage: true,
  });
});
