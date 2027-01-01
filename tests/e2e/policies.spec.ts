import { expect, test } from "@playwright/test";

test("publishes current privacy and terms sections", async ({ page }) => {
  await page.goto("/privacy");
  await expect(
    page.getByRole("heading", { name: "Privacy policy", level: 1 }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Analytics and cookies" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "EU and UK visitors" })).toBeVisible();
  await expect(page.getByText(/does not sell personal information/)).toBeVisible();

  await page.goto("/terms");
  await expect(
    page.getByRole("heading", { name: "Terms of use", level: 1 }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Acceptable use" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Limits on liability" })).toBeVisible();
  await expect(page.getByText(/will not exceed USD 50/)).toBeVisible();
});
