import { expect, test } from "@playwright/test";
import { extraction } from "../fixtures/extraction";
import { cvText, matching } from "../fixtures/matching";

test("reviews evidence, corrects locally, restores quotes, and resets edited input", async ({ page }) => {
  let release: () => void = () => {};
  const gate = new Promise<void>((resolve) => { release = resolve; });
  const bodies: unknown[] = [];
  await page.route("**/api/extract", (route) => route.fulfill({ json: extraction }));
  await page.route("**/api/match", async (route) => {
    expect(route.request().method()).toBe("POST");
    bodies.push(route.request().postDataJSON());
    await gate;
    await route.fulfill({ json: matching });
  });
  await page.goto("/analyze");
  await page.getByRole("button", { name: "Fill example" }).click();
  await page.getByRole("textbox", { name: "Your CV", exact: true }).fill(cvText);
  await page.getByRole("button", { name: "Extract job requirements", exact: true }).click();
  const review = page.getByRole("region", { name: "See what your CV proves" });
  const consent = review.getByRole("checkbox");
  await expect(consent).not.toBeChecked();
  await expect(review.getByRole("button", { name: "Review CV evidence", exact: true })).toBeDisabled();
  await consent.check();
  await review.getByRole("button", { name: "Review CV evidence", exact: true }).click();
  const status = review.getByRole("status");
  await expect(status).toHaveText("Reviewing CV evidence");
  await expect(review.getByRole("button", { name: "Reviewing CV evidence" })).toBeDisabled();
  await expect.poll(() => bodies.length).toBe(1);
  expect(bodies).toEqual([{
    cvText,
    requirements: extraction.requirements,
    consentToAiProcessing: true,
  }]);
  await expect(status.locator("canvas")).toHaveAttribute("aria-hidden", "true");
  release();
  const js = review.getByRole("article", { name: "JavaScript evidence assessment" });
  await expect(js.locator("blockquote")).toContainText("Built interactive JavaScript web pages.");
  await expect(review.getByRole("article", { name: "Relevant degree evidence assessment" })).toContainText("Evidence could not be verified");
  const readiness = review.getByRole("region", { name: "Your readiness, with evidence" });
  const summary = readiness.getByRole("region", { name: "Live readiness summary" });
  const warning = readiness.getByRole("region", { name: "Eligibility needs your attention" });
  await expect(summary.getByText("70%", { exact: true })).toBeVisible();
  await expect(summary).toContainText("Based on 2 of 3 requirements. 1 unknown.");
  await expect(summary.getByRole("heading", { name: "Apply While Learning" })).toBeVisible();
  await expect(warning).toContainText("Relevant degree");
  await readiness.screenshot({ path: `docs/design/screenshots/readiness-${page.viewportSize()?.width}.png` });
  await review.screenshot({ path: `docs/design/screenshots/matching-${page.viewportSize()?.width}.png` });
  await js.getByLabel("Your assessment for JavaScript").selectOption("weak");
  await expect(js.getByText("self-reported", { exact: true })).toBeVisible();
  await expect(js.locator("blockquote")).toHaveCount(0);
  await expect(js.getByLabel("Your assessment for JavaScript")).toHaveValue("weak");
  await expect(summary.getByText("35%", { exact: true })).toBeVisible();
  await js.getByRole("button", { name: "Restore original assessment" }).click();
  await expect(js.locator("blockquote")).toBeVisible();
  await expect(js.getByText("self-reported", { exact: true })).toHaveCount(0);
  await expect(js.getByLabel("Your assessment for JavaScript")).toHaveValue("matched");
  await expect(summary.getByText("70%", { exact: true })).toBeVisible();
  await review.getByLabel("Your assessment for Git", { exact: true }).selectOption("matched");
  await expect(summary.getByRole("heading", { name: "Apply While Learning" })).toBeVisible();
  await expect(warning).toBeVisible();
  await review.getByLabel("Your assessment for Relevant degree", { exact: true }).selectOption("matched");
  await expect(summary.getByRole("heading", { name: "Apply Now", exact: true })).toBeVisible();
  await expect(summary.getByText("100%", { exact: true })).toHaveCount(3);
  await expect(warning).toHaveCount(0);
  for (const name of ["JavaScript", "Relevant degree", "Git"]) {
    await review.getByLabel(`Your assessment for ${name}`, { exact: true }).selectOption("unknown");
  }
  await expect(summary).toContainText("Based on 0 of 3 requirements. 3 unknown.");
  await expect(summary).toContainText("Review unknown assessments to add evidence and calculate readiness.");
  await expect(summary.getByText(/^\d+%$/)).toHaveCount(0);
  expect(bodies).toHaveLength(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole("textbox", { name: "Your CV", exact: true }).fill(`${cvText} Updated.`);
  await expect(review).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Job requirements" })).toHaveCount(0);
});
