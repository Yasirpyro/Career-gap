import { expect, test } from "@playwright/test";

test("foundation input and sample report work without API calls", async ({ page }) => {
  const apiRequests: string[] = [];
  const runtimeErrors: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.startsWith("/api/")) {
      apiRequests.push(request.url());
    }
  });
  page.on("pageerror", (error) => runtimeErrors.push(error.message));

  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("STEP. PROVEN.");
  await page.getByRole("link", { name: "Start with your CV" }).click();
  await expect(page).toHaveURL(/\/analyze$/);

  const cv = page.getByRole("textbox", { name: "Your CV" });
  const job = page.getByRole("textbox", { name: "Target Job" });
  const check = page.getByRole("button", { name: "Extract job requirements", exact: true });
  await expect(page.getByRole("button", { name: "Start over" })).toHaveCount(0);
  if (page.viewportSize()?.width === 360) {
    const box = await cv.boundingBox();
    expect(box?.y).toBeLessThan(600);
  }
  await expect(check).toBeDisabled();
  await cv.fill("Too short");
  await job.fill("Too short");
  await expect(cv).toHaveAttribute("aria-invalid", "true");
  await expect(job).toHaveAttribute("aria-invalid", "false");
  await expect(page.getByText("Add at least 200 characters.", { exact: true })).toHaveCount(1);
  await expect(check).toBeDisabled();

  await cv.fill("C".repeat(199));
  await job.fill("J".repeat(200));
  await expect(check).toBeDisabled();
  await cv.fill("C".repeat(200));
  await expect(check).toBeEnabled();
  await expect(cv).toHaveAttribute("maxlength", "12000");
  await expect(job).toHaveAttribute("maxlength", "12000");
  await expect(page).toHaveURL(/\/analyze$/);

  await page.getByLabel("Daily learning time").selectOption("4");
  await page.getByRole("button", { name: "Fill example" }).click();
  expect((await cv.inputValue()).length).toBeGreaterThanOrEqual(200);
  expect((await job.inputValue()).length).toBeGreaterThanOrEqual(200);
  await expect(page.getByLabel("Daily learning time")).toHaveValue("2");
  await expect(check).toBeEnabled();
  await expect(page.getByRole("status", { includeHidden: true }).first()).toBeEmpty();
  await page.getByRole("link", { name: "Try example report", exact: true }).click();
  await expect(page).toHaveURL(/\/report$/);
  const summary = page.getByRole("region", { name: "Readiness summary" });
  await expect(summary.getByText("49%", { exact: true })).toBeVisible();
  await expect(summary).toContainText("Based on 6 of 7 requirements. 1 unknown.");
  await expect(summary).toContainText("Apply While Learning");
  await expect(summary).toContainText("not an ATS score or hiring probability");
  await summary.getByText("How this score works", { exact: true }).click();
  await expect(summary.getByText(/Required evidence carries 70%/)).toBeVisible();
  const days = page.locator("#roadmap details");
  await expect(days).toHaveCount(14);
  const lastDay = days.last();
  await expect(lastDay.locator("summary")).toContainText("Day 14");
  await lastDay.locator("summary").click();
  await expect(lastDay).toHaveAttribute("open", "");
  await expect(lastDay).toContainText("CV");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(apiRequests).toEqual([]);
  expect(runtimeErrors).toEqual([]);
});
