import { expect, test } from "@playwright/test";
import { openMainNavigation } from "../fixtures/main-navigation";

test("imports a public job without moving the aligned text fields", async ({
  page,
}) => {
  await page.route("**/api/import-job", (route) =>
    route.fulfill({
      json: {
        jobDescription: "Required: TypeScript and React experience.",
        sourceUrl: "https://example.com/job",
        jobTitle: "Frontend developer",
        company: "Example",
      },
    }),
  );
  await page.goto("/analyze");
  await page.getByLabel("Job listing URL").fill("https://example.com/job");
  await page
    .getByRole("button", { name: "Import requirements", exact: true })
    .click();
  await expect(page.locator("#job")).toHaveValue(
    "Required: TypeScript and React experience.",
  );
  await expect(
    page.getByText("Requirements imported. Review the text before continuing."),
  ).toBeVisible();
  const cv = await page.locator("#cv").boundingBox();
  const job = await page.locator("#job").boundingBox();
  if (page.viewportSize()!.width >= 1000) expect(cv!.y).toBe(job!.y);
  await expect(
    page.getByLabel("Previous PDF CV", { exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: `docs/design/screenshots/job-import-${page.viewportSize()!.width}.png`,
    fullPage: true,
  });
});

test("blocked imports preserve the existing description", async ({ page }) => {
  await page.route("**/api/import-job", (route) =>
    route.fulfill({
      status: 422,
      json: {
        message: "This website blocks imports. Paste the requirements instead.",
      },
    }),
  );
  await page.goto("/analyze");
  await page.locator("#job").fill("Keep my existing requirements.");
  page.on("dialog", (dialog) => dialog.accept());
  await page
    .getByLabel("Job listing URL")
    .fill("https://linkedin.com/jobs/123");
  await page
    .getByRole("button", { name: "Import requirements", exact: true })
    .click();
  await expect(
    page.getByText(
      "This website blocks imports. Paste the requirements instead.",
    ),
  ).toBeVisible();
  await expect(page.locator("#job")).toHaveValue(
    "Keep my existing requirements.",
  );
});

test("profile offers optional Google sign-in and keeps guest analysis available", async ({
  page,
}) => {
  await page.goto("/profile");
  await expect(
    page.getByRole("heading", { name: "Your skill evidence", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Continue with Google" }),
  ).toBeVisible();
  await expect(
    page.getByText(
      "Your analyses, saved reports, and PDF uploads remain available without an account.",
    ),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: `docs/design/screenshots/skill-profile-${page.viewportSize()!.width}.png`,
    fullPage: true,
  });
  await (await openMainNavigation(page))
    .getByRole("link", { name: "Your fit" })
    .click();
  await expect(page.locator("#cv")).toBeVisible();
});

test("an in-flight import cannot overwrite newer edits", async ({ page }) => {
  let finish: (() => void) | undefined;
  const wait = new Promise<void>((resolve) => {
    finish = resolve;
  });
  await page.route("**/api/import-job", async (route) => {
    await wait;
    await route.fulfill({
      json: {
        jobDescription: "Imported requirements",
        sourceUrl: "https://example.com/job",
        jobTitle: null,
        company: null,
      },
    });
  });
  await page.goto("/analyze");
  await page.getByLabel("Job listing URL").fill("https://example.com/job");
  await page
    .getByRole("button", { name: "Import requirements", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Cancel import" }),
  ).toBeVisible();
  await page.locator("#job").fill("Newer text must survive.");
  finish!();
  await expect(
    page.getByText("Your job description changed. Import again to replace it."),
  ).toBeVisible();
  await expect(page.locator("#job")).toHaveValue("Newer text must survive.");
});

test("cancelled imports keep the current input", async ({ page }) => {
  await page.route("**/api/import-job", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await route.abort().catch(() => {});
  });
  await page.goto("/analyze");
  await page.getByLabel("Job listing URL").fill("https://example.com/job");
  await page
    .getByRole("button", { name: "Import requirements", exact: true })
    .click();
  await page.getByRole("button", { name: "Cancel import" }).click();
  await expect(
    page.getByText("Import stopped. Your existing text is unchanged."),
  ).toBeVisible();
  await expect(page.locator("#job")).toHaveValue("");
});
