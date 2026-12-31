import { expect, test } from "@playwright/test";
import { extraction } from "../fixtures/extraction";

test("extracts JD only, shows loading, and clears edited results", async ({ page }) => {
  let release: () => void = () => {};
  const gate = new Promise<void>((resolve) => { release = resolve; });
  const bodies: unknown[] = [];
  await page.route("**/api/extract", async (route) => {
    expect(route.request().method()).toBe("POST");
    bodies.push(route.request().postDataJSON());
    await gate;
    await route.fulfill({ json: extraction });
  });
  await page.goto("/analyze");
  await page.getByRole("button", { name: "Fill example" }).click();
  const jd = await page.getByLabel("Target Job").inputValue();
  await page.getByRole("button", { name: "Extract job requirements", exact: true }).click();
  await expect(page.getByRole("status").first()).toHaveText("Extracting job requirements");
  await expect(page.getByRole("button", { name: "Extracting job requirements", exact: true })).toBeDisabled();
  await expect(page.locator("form")).toHaveAttribute("aria-busy", "true");
  await expect.poll(() => bodies.length).toBe(1);
  expect(bodies).toEqual([{ jobDescription: jd }]);
  const status = page.getByRole("status").first();
  await expect(status.locator("canvas")).toHaveAttribute("aria-hidden", "true");
  release();
  const result = page.getByRole("region", { name: "Job requirements" });
  await expect(result).toBeVisible();
  await expect(result.getByRole("heading", { name: "Required (2)", exact: true })).toBeVisible();
  await expect(result.getByRole("heading", { name: "Preferred (1)", exact: true })).toBeVisible();
  await expect(result.getByText("Eligibility", { exact: true })).toHaveCount(1);
  await expect(result.getByRole("listitem").filter({ hasText: "Relevant degree" })).toContainText("Eligibility");
  await expect(result).toContainText("Frontend Intern · QA Studio");
  await expect(page.getByRole("status").first()).toHaveText("3 job requirements extracted.");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole("textbox", { name: "Your CV", exact: true }).fill("Updated CV ".repeat(25));
  await expect(result).toHaveCount(0);
  await expect(page.getByRole("status", { includeHidden: true }).first()).toBeEmpty();
  expect(bodies).toHaveLength(1);
});

test("rate limit permits retry and malformed output offers offline fallback", async ({ page }) => {
  let calls = 0;
  await page.route("**/api/extract", async (route) => {
    calls += 1;
    if (calls === 1) {
      await route.fulfill({ status: 429, json: { code: "RATE_LIMITED", message: "Wait a moment, then retry." } });
    } else if (calls === 2) {
      await route.fulfill({ json: extraction });
    } else {
      await route.fulfill({ json: { jobTitle: null, company: null, requirements: [] } });
    }
  });
  await page.goto("/analyze");
  await page.getByRole("button", { name: "Fill example" }).click();
  const extract = page.getByRole("button", { name: "Extract job requirements", exact: true });
  await extract.click();
  const alert = page.getByRole("alert").filter({ has: page.getByRole("heading", { name: "Requirements couldn’t be extracted" }) });
  await expect(alert).toContainText("Wait a moment, then retry.");
  await page.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(page.getByRole("region", { name: "Job requirements" })).toBeVisible();
  await expect(alert).toHaveCount(0);
  await page.getByRole("textbox", { name: "Target Job", exact: true }).fill("Updated job description ".repeat(20));
  await expect(page.getByRole("region", { name: "Job requirements" })).toHaveCount(0);
  await extract.click();
  await expect(alert).toContainText("The response did not contain valid job requirements.");
  await page.getByRole("link", { name: "View sample report", exact: true }).click();
  await expect(page).toHaveURL(/\/report$/);
  await expect(page.getByRole("region", { name: "Readiness summary" })).toContainText("49%");
  expect(calls).toBe(3);
});

test("editing a pending JD discards the stale response", async ({ page }) => {
  let release: () => void = () => {};
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let received = false;
  await page.route("**/api/extract", async (route) => {
    received = true;
    await gate;
    await route.fulfill({ json: extraction }).catch(() => {});
  });
  await page.goto("/analyze");
  await page.getByRole("button", { name: "Fill example" }).click();
  await page.getByRole("button", { name: "Extract job requirements", exact: true }).click();
  await expect.poll(() => received).toBe(true);
  await page.getByLabel("Target Job").fill("Changed job description ".repeat(20));
  await expect(page.getByRole("status", { includeHidden: true }).first()).toBeEmpty();
  release();
  await page.unrouteAll({ behavior: "wait" });
  await expect(page.getByRole("region", { name: "Job requirements" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Requirements couldn’t be extracted" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Extract job requirements", exact: true })).toBeEnabled();
});
