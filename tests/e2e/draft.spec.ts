import { expect, test } from "@playwright/test";
import { extraction } from "../fixtures/extraction";
import { cvText, matching } from "../fixtures/matching";
import { roadmap } from "../fixtures/roadmap";
import { openMainNavigation } from "../fixtures/main-navigation";

test("keeps an unsaved analysis, corrections, and task progress until Start over", async ({
  page,
}) => {
  await page.route("**/api/extract", (route) =>
    route.fulfill({ json: extraction }),
  );
  await page.route("**/api/match", (route) =>
    route.fulfill({ json: matching }),
  );
  await page.route("**/api/roadmap", (route) =>
    route.fulfill({ json: roadmap }),
  );
  await page.goto("/analyze");
  await page.getByRole("button", { name: "Fill example" }).click();
  await page.locator("#cv").fill(cvText);
  const job = await page.locator("#job").inputValue();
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
  await page
    .getByLabel("Your assessment for JavaScript", { exact: true })
    .selectOption("weak");
  await page
    .getByRole("button", { name: "Build 14-day plan", exact: true })
    .click();
  const plan = page.getByRole("region", { name: "14 days. More to show." });
  await expect(plan.locator("details")).toHaveCount(14);
  await plan.locator("details").first().locator("summary").click();
  const task = plan.getByRole("checkbox").first();
  await task.check();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(localStorage.getItem("careergap.analysis-draft.v1")!)
            .report.roadmap[0].completed,
      ),
    )
    .toBe(true);
  await (await openMainNavigation(page))
    .getByRole("link", { name: "Overview" })
    .click();
  await (await openMainNavigation(page))
    .getByRole("link", { name: "Your fit" })
    .click();
  await expect(page.locator("#cv")).toHaveValue(cvText);
  await expect(page.locator("#job")).toHaveValue(job);
  await expect(
    page.getByLabel("Your assessment for JavaScript", { exact: true }),
  ).toHaveValue("weak");
  await expect(plan.locator("details")).toHaveCount(14);
  await page.reload();
  await expect(
    page.getByLabel("Your assessment for JavaScript", { exact: true }),
  ).toHaveValue("weak");
  await plan.locator("details").first().locator("summary").click();
  await expect(task).toBeChecked();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Start over", exact: true }).click();
  await expect(page.locator("#cv")).toHaveValue("");
  await expect(
    page.getByRole("region", { name: "See what your CV proves" }),
  ).toHaveCount(0);
  await page.reload();
  await expect(page.locator("#cv")).toHaveValue("");
  await expect(page.getByRole("button", { name: "Start over" })).toHaveCount(0);
});
