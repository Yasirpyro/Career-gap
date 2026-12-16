import { expect, test } from "@playwright/test";

test("restored drafts explain recovery and reset clears the message", async ({
  page,
}) => {
  await page.goto("/analyze");
  await page
    .getByLabel("Your CV", { exact: true })
    .fill("Draft experience to keep.");
  await page.reload();
  await expect(
    page.getByText(/Your draft was restored from this browser/),
  ).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Start over", exact: true }).click();
  await expect(
    page.getByText(/Your draft was restored from this browser/),
  ).toHaveCount(0);
});

test("empty reports offer a next step without a destructive action", async ({
  page,
}) => {
  await page.goto("/reports");
  await expect(
    page.getByRole("heading", { name: "No saved reports yet" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Start with your CV" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "View sample report" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Delete saved reports" }),
  ).toHaveCount(0);
});

test("mobile navigation and score explanation support the keyboard", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/report");
  if (page.viewportSize()!.width < 768) {
    const menu = page.locator("header details > summary");
    await menu.focus();
    await menu.press("Enter");
    await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeVisible();
    await menu.press("Enter");
    await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeHidden();
  }
  const score = page.getByRole("region", { name: "Readiness summary" });
  const explanation = score.locator("summary");
  await explanation.focus();
  await explanation.press("Enter");
  await expect(score.getByText(/Each group score equals/)).toBeVisible();
  await expect(score.getByText("49%", { exact: true })).toBeVisible();
});
