import { extraction } from "../fixtures/extraction";
import { matching } from "../fixtures/matching";
import { expect, test } from "@playwright/test";
import path from "node:path";
const fixture = (name: string) => path.resolve("tests/fixtures/pdf", name);
test("imports a PDF locally after editable preview and keeps normal analysis entry", async ({
  page,
}) => {
  const api: string[] = [];
  const errors: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/")) api.push(r.url());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/analyze");
  const cv = page.getByRole("textbox", { name: "Your CV", exact: true });
  await cv.fill("Existing CV");
  await page.locator("#cv-pdf").setInputFiles(fixture("cv.pdf"));
  const preview = page.getByRole("textbox", {
    name: "Extracted CV text",
    exact: true,
  });

  await expect(preview).toHaveValue(/Ali Khan/);
  await expect(cv).toHaveValue("Existing CV");
  await preview.fill((await preview.inputValue()) + " Edited locally.");
  await preview.screenshot({ path: "test-results/pdf-preview.png" });
  await page.screenshot({
    path: `docs/design/screenshots/pdf-upload-${page.viewportSize()?.width}.png`,
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Use extracted text", exact: true })
    .click();
  await expect(cv).toHaveValue(/Edited locally/);
  await page
    .getByRole("textbox", { name: "Target Job", exact: true })
    .fill("Frontend developer role using JavaScript and Git. ".repeat(8));
  await expect(
    page.getByRole("button", { name: "Extract job requirements", exact: true }),
  ).toBeEnabled();
  expect(api).toEqual([]);
  let submitted: unknown;
  await page.route("**/api/extract", (route) =>
    route.fulfill({ json: extraction }),
  );
  await page.route("**/api/match", (route) => {
    submitted = route.request().postDataJSON();
    return route.fulfill({
      json: {
        ...matching,
        matches: matching.matches.map((m) => ({
          ...m,
          status: "missing",
          evidence: null,
          evidenceRejected: false,
        })),
      },
    });
  });
  await page
    .getByRole("button", { name: "Extract job requirements", exact: true })
    .click();
  await page
    .getByRole("region", { name: "See what your CV proves" })
    .getByRole("checkbox")
    .check();
  await page
    .getByRole("button", { name: "Review CV evidence", exact: true })
    .click();
  await expect
    .poll(() => submitted)
    .toEqual({
      cvText: await cv.inputValue(),
      requirements: extraction.requirements,
      consentToAiProcessing: true,
    });
  expect(errors).toEqual([]);
});
test("rejects unreadable PDFs and preserves existing CV", async ({ page }) => {
  await page.goto("/analyze");
  const cv = page.getByRole("textbox", { name: "Your CV", exact: true });
  await cv.fill("Keep this CV");
  const upload = page.locator("#cv-pdf");
  for (const [name, message] of [
    ["blank.pdf", "No selectable text"],
    ["locked.pdf", "password protected"],
    ["pages.pdf", "20 pages"],
    ["long.pdf", "12,000"],
  ]) {
    await upload.setInputFiles(fixture(name));
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      message,
    );
    await expect(cv).toHaveValue("Keep this CV");
  }
  await upload.setInputFiles({
    name: "broken.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("bad"),
  });
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "not a valid PDF",
  );
  await upload.setInputFiles({
    name: "large.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.alloc(5 * 1024 * 1024 + 1),
  });
  await expect(page.getByRole("main").getByRole("alert")).toContainText("5 MB");
  await upload.setInputFiles(fixture("cv.pdf"));
  await expect(
    page.getByRole("textbox", { name: "Extracted CV text", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Discard preview", exact: true })
    .click();
  await expect(cv).toHaveValue("Keep this CV");
  await expect(
    page.getByRole("textbox", { name: "Extracted CV text", exact: true }),
  ).toHaveCount(0);
});

test("cancels PDF reading without stale text replacing the CV", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/pdfjs/pdf.worker.min.mjs", async (route) => {
    await gate;
    await route.continue().catch(() => {});
  });
  await page.goto("/analyze");
  const cv = page.getByRole("textbox", { name: "Your CV", exact: true });
  await cv.fill("Original CV");
  await page.locator("#cv-pdf").setInputFiles(fixture("cv.pdf"));
  await page
    .getByRole("button", { name: "Cancel PDF reading", exact: true })
    .click();
  release();
  await page.unrouteAll({ behavior: "wait" });
  await expect(cv).toHaveValue("Original CV");
  await expect(
    page.getByRole("textbox", { name: "Extracted CV text", exact: true }),
  ).toHaveCount(0);
  await page.locator("#cv-pdf").setInputFiles(fixture("cv.pdf"));
  await expect(
    page.getByRole("textbox", { name: "Extracted CV text", exact: true }),
  ).toHaveValue(/Ali Khan/);
  expect(errors).toEqual([]);
});
