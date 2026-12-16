import { expect, test } from "@playwright/test";
import { savedReport } from "../fixtures/saved-report";
import { openMainNavigation } from "../fixtures/main-navigation";

test("uses readable body typography, ordered navigation and direct PDF download", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(
    (report) =>
      localStorage.setItem(
        "careergap.reports.v1",
        JSON.stringify({ version: 1, reports: [report] }),
      ),
    savedReport,
  );
  await page.goto("/reports?id=" + savedReport.id);
  const nav = await openMainNavigation(page);
  expect(await nav.getByRole("link").allTextContents()).toEqual([
    "Overview",
    "Your fit",
    "Sample report",
    "Skill profile",
    "Saved reports",
  ]);
  const fonts = await page.evaluate(() => ({
    body: getComputedStyle(document.body).fontFamily,
    heading: getComputedStyle(document.querySelector("h1")!).fontFamily,
    primary: getComputedStyle(document.documentElement)
      .getPropertyValue("--primary")
      .trim(),
  }));
  expect(fonts.body).toContain("Inter");
  expect(fonts.heading).toContain("Century Gothic");
  expect(fonts.primary).toBe("#0f766e");
  await page
    .getByRole("button", { name: "Download PDF report", exact: true })
    .waitFor();
  await page.screenshot({
    path: `docs/design/screenshots/refined-report-${page.viewportSize()?.width}.png`,
    fullPage: true,
  });
  const download = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Download PDF report", exact: true })
    .click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^GapLoom-.+\.pdf$/);
  await file.saveAs(info.outputPath("downloaded-report.pdf"));
  expect(await file.failure()).toBeNull();
  await expect(
    page.getByRole("button", { name: "Print report", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(errors).toEqual([]);
});
