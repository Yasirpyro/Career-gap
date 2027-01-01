import { expect, test } from "@playwright/test";
import { extraction } from "../fixtures/extraction";
import { cvText, matching } from "../fixtures/matching";
import { roadmap, searchQuery } from "../fixtures/roadmap";

test("builds a budgeted plan, retries, tracks tasks locally, and resets stale plans", async ({ page }) => {
  let release: () => void = () => {};
  const gate = new Promise<void>((resolve) => { release = resolve; });
  const bodies: unknown[] = [];
  await page.route("**/api/extract", (route) => route.fulfill({ json: extraction }));
  await page.route("**/api/match", (route) => route.fulfill({ json: matching }));
  await page.route("**/api/roadmap", async (route) => {
    expect(route.request().method()).toBe("POST");
    bodies.push(route.request().postDataJSON());
    if (bodies.length === 1) {
      await gate;
      await route.fulfill({ status: 503, json: { code: "TIMEOUT", message: "Building the plan took too long. Please retry." } });
    } else {
      await route.fulfill({ json: roadmap });
    }
  });
  await page.goto("/analyze");
  await page.getByRole("button", { name: "Fill example" }).click();
  await page.getByRole("textbox", { name: "Your CV", exact: true }).fill(cvText);
  await page.getByLabel("Daily learning time").selectOption("3");
  await page.getByRole("button", { name: "Extract job requirements", exact: true }).click();
  await page.getByRole("region", { name: "See what your CV proves" }).getByRole("checkbox").check();
  await page.getByRole("button", { name: "Review CV evidence", exact: true }).click();
  const plan = page.getByRole("region", { name: "14 days. More to show.", exact: true });
  await plan.getByRole("button", { name: "Build 14-day plan", exact: true }).click();
  const status = plan.getByRole("status");
  await expect(status).toHaveText("Building improvement plan");
  await expect(plan.getByRole("button", { name: "Building improvement plan" })).toBeDisabled();
  await expect.poll(() => bodies.length).toBe(1);
  expect(bodies[0]).toEqual({ hoursPerDay: 3, gaps: [{ requirementId: "git", priority: 1.2, estimatedHours: 6, provableByProject: true, name: "Git" }] });
  await expect(status.locator("canvas")).toHaveAttribute("aria-hidden", "true");
  release();
  await expect(plan.getByRole("alert")).toContainText("Building the plan took too long.");
  await plan.getByRole("button", { name: "Retry improvement plan" }).click();
  await expect(plan.locator("details")).toHaveCount(14);
  await expect(plan.getByRole("status")).toHaveText("0 of 14 tasks completed.");
  await plan.locator("details").first().locator("summary").click();
  const checkbox = plan.getByRole("checkbox", { name: "Complete Practice Git 1", exact: true });
  await checkbox.check();
  await expect(plan.getByRole("status")).toHaveText("1 of 14 tasks completed.");
  await checkbox.uncheck();
  await expect(plan.getByRole("status")).toHaveText("0 of 14 tasks completed.");
  await expect(plan.getByRole("link", { name: "GitHub Skills" })).toHaveAttribute("href", "https://skills.github.com/");
  await plan.locator("details").nth(1).locator("summary").click();
  await expect(plan.getByRole("link", { name: "Search free learning resources" })).toHaveAttribute("href", `https://www.google.com/search?q=${encodeURIComponent(searchQuery)}`);
  await expect(plan.locator("details").last()).toContainText("Update your CV");
  expect(bodies).toHaveLength(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await plan.screenshot({ path: `docs/design/screenshots/roadmap-${page.viewportSize()?.width}.png` });
  await page.getByLabel("Your assessment for JavaScript", { exact: true }).selectOption("weak");
  await expect(plan.locator("details")).toHaveCount(0);
  await plan.getByRole("button", { name: "Build 14-day plan", exact: true }).click();
  await expect(plan.locator("details")).toHaveCount(14);
  await page.getByLabel("Daily learning time").selectOption("1");
  await expect(page.getByRole("article", { name: "JavaScript evidence assessment" })).toBeVisible();
  await expect(plan.locator("details")).toHaveCount(0);
  expect(bodies).toHaveLength(3);
});
